import { readdirSync, readFileSync } from "node:fs"
import { basename, dirname, join } from "node:path"
import ts from "typescript"

const localName = /^SCx[A-Z][A-Za-z0-9]*$/
const styleName = /^(?!(?:SCx|Styled)[A-Z])[A-Z][A-Za-z0-9]*$/
const maxInlineStyles = 5

function hasSingleComponentConsumer(filename) {
    const directory = dirname(filename)
    const consumers = readdirSync(directory, { withFileTypes: true }).filter(
        entry => {
            if (
                !entry.isFile() ||
                !/\.tsx?$/.test(entry.name) ||
                entry.name === "styles.ts"
            ) {
                return false
            }
            const source = readFileSync(join(directory, entry.name), "utf8")
            return ts
                .preProcessFile(source)
                .importedFiles.some(file =>
                    /^\.\/styles(?:\.ts)?$/.test(file.fileName)
                )
        }
    )
    return consumers.length === 1 && consumers[0].name.endsWith(".tsx")
}

export const cssInJs = {
    meta: {
        type: "suggestion",
        schema: [],
        messages: {
            importStyles: '使用 import * as SC from "./styles" 导入样式。',
            file: "请在组件的 .tsx 文件或同级 styles.ts 中定义 styled 样式。",
            declaration: "请在模块顶层使用 const 声明样式组件。",
            localName:
                "组件文件中的样式组件应为私有，并使用 SCxButton 形式命名。",
            styleName: "styles.ts 中的样式组件应使用 Button 形式的语义名称。",
            extract:
                "此组件有 {{count}} 个 styled 声明，请将整组移入同级 styles.ts。",
            inline: "这 {{count}} 个 styled 声明仅供一个组件使用，请移回组件文件并加上 SCx 前缀。"
        }
    },
    create(context) {
        const isStylesFile = basename(context.filename) === "styles.ts"
        const isComponentFile = context.filename.endsWith(".tsx")
        const factories = new Set()
        const namespaces = new Set()
        const declarations = new Set()

        function isFactory(node) {
            if (node.type === "Identifier") {
                return factories.has(node.name)
            }
            return (
                node.type === "MemberExpression" &&
                !node.computed &&
                namespaces.has(node.object.name) &&
                ["styled", "default"].includes(node.property.name)
            )
        }

        function usesStyled(node) {
            while (node) {
                if (isFactory(node)) {
                    return true
                }
                if (node.type === "MemberExpression") {
                    node = node.object
                    continue
                }
                if (node.type === "CallExpression") {
                    node = node.callee
                    continue
                }
                return false
            }
            return false
        }

        function checkDeclaration(node) {
            if (!isStylesFile && !isComponentFile) {
                context.report({ node, messageId: "file" })
                return
            }
            const declaration = node.parent
            const statement = declaration.parent
            const owner = statement.parent
            const exported = owner?.type === "ExportNamedDeclaration"
            const topLevel = exported ? owner.parent : owner
            if (
                declaration.type !== "VariableDeclarator" ||
                declaration.id.type !== "Identifier" ||
                statement.kind !== "const" ||
                topLevel?.type !== "Program"
            ) {
                context.report({ node, messageId: "declaration" })
                return
            }
            declarations.add(declaration)
            if (isStylesFile && !styleName.test(declaration.id.name)) {
                context.report({ node: declaration.id, messageId: "styleName" })
            }
            if (
                isComponentFile &&
                (exported || !localName.test(declaration.id.name))
            ) {
                context.report({ node: declaration.id, messageId: "localName" })
            }
        }

        return {
            "Program:exit"(node) {
                const count = declarations.size
                if (isComponentFile && count > maxInlineStyles) {
                    context.report({
                        node,
                        messageId: "extract",
                        data: { count }
                    })
                }
                if (
                    isStylesFile &&
                    count > 0 &&
                    count <= maxInlineStyles &&
                    hasSingleComponentConsumer(context.filename)
                ) {
                    context.report({
                        node,
                        messageId: "inline",
                        data: { count }
                    })
                }
            },
            Program(program) {
                for (const node of program.body) {
                    if (node.type !== "ImportDeclaration") {
                        continue
                    }
                    if (/(?:^|\/)styles(?:\.ts)?$/.test(node.source.value)) {
                        const [specifier] = node.specifiers
                        if (
                            node.specifiers.length !== 1 ||
                            specifier.type !== "ImportNamespaceSpecifier" ||
                            specifier.local.name !== "SC"
                        ) {
                            context.report({ node, messageId: "importStyles" })
                        }
                    }
                    if (node.source.value !== "styled-components") {
                        continue
                    }
                    for (const specifier of node.specifiers) {
                        if (specifier.type === "ImportNamespaceSpecifier") {
                            namespaces.add(specifier.local.name)
                            continue
                        }
                        if (
                            specifier.type === "ImportDefaultSpecifier" ||
                            ["styled", "default"].includes(
                                specifier.imported?.name
                            )
                        ) {
                            factories.add(specifier.local.name)
                        }
                    }
                }
            },
            TaggedTemplateExpression(node) {
                if (usesStyled(node.tag)) {
                    checkDeclaration(node)
                }
            },
            CallExpression(node) {
                const { callee, parent } = node
                if (
                    isFactory(callee) ||
                    (callee.type === "MemberExpression" &&
                        ["attrs", "withConfig"].includes(
                            callee.property.name
                        )) ||
                    (parent.type === "TaggedTemplateExpression" &&
                        parent.tag === node) ||
                    (parent.type === "MemberExpression" &&
                        parent.object === node)
                ) {
                    return
                }
                if (usesStyled(callee)) {
                    checkDeclaration(node)
                }
            }
        }
    }
}
