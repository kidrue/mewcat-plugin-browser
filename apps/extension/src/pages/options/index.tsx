import { useAtomValue } from "jotai"
import React, {
    startTransition,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react"
import { ErrorBoundary } from "react-error-boundary"

import { EXTENSION_INFO, languages, NAVIGATION_ITEMS } from "@/constants"

import * as SC from "./styles"

import "@/styles/options.scss"

import { useSetAtom } from "jotai"

import { ErrorFallback } from "@/components/ErrorFallback"
import ReadingGuide from "@/components/ReadingGuide"
import { captureExtensionException } from "@/services/monitoring"
import { configAtom, updateConfigAtom } from "@/state"

import OptionsContentHeader from "../../components/OptionsContentHeader"
import OptionsSidebar from "../../components/OptionsSidebar"
import { About } from "./About"
import { Analytics } from "./Analytics"
import { Basic } from "./Basic"
import { Image } from "./Image"
import { resolveOptionsTab } from "./navigation"
import { Selection } from "./Selection"
import { TokenUsage } from "./TokenUsage"
import TranslateServices from "./TranslateServices"

export const IndexOptions: React.FC = () => {
    const mainContentRef = useRef<HTMLElement>(null)

    const tabFromHash = useCallback(() => resolveOptionsTab(location.hash), [])

    const [activeTab, setActiveTab] = useState(tabFromHash)

    const config = useAtomValue(configAtom)

    const updateConfig = useSetAtom(updateConfigAtom)

    useEffect(() => {
        const listener = () => setActiveTab(tabFromHash())
        window.addEventListener("hashchange", listener)
        return () => window.removeEventListener("hashchange", listener)
    }, [tabFromHash])

    const renderContent = useCallback(() => {
        switch (activeTab) {
            case "analytics":
                return <Analytics />
            case "basic":
                return <Basic />
            case "translation":
                return <TranslateServices />
            case "selection":
                return <Selection />
            case "image":
                return <Image />
            case "usage":
                return <TokenUsage />
            case "about":
                return <About />
            default:
                return <Basic />
        }
    }, [activeTab])

    // 报头右侧常驻的状态摘要：源语言 → 目标语言 · 当前模型。
    // 当前所在的 tab 已由书脊上的朱砂竖线指示，标题不再随 tab 变化。
    const statusSummary = useMemo(() => {
        const labelOf = (code?: string) =>
            languages.languages.find(item => item.value === code)?.label
        const source = labelOf(config?.detectedLanguage) ?? "自动检测"
        const target = labelOf(config?.targetLanguage) ?? "简体中文"
        const model = config?.aiModelList?.find(
            item => item.id === config?.currentModel
        )?.name
        return model
            ? `${source} → ${target} · ${model}`
            : `${source} → ${target}`
    }, [
        config?.detectedLanguage,
        config?.targetLanguage,
        config?.currentModel,
        config?.aiModelList
    ])

    return (
        <SC.Container className="options-container">
            <SC.SidebarWrapper>
                <OptionsSidebar
                    title="译趣喵"
                    subtitle="高级设置"
                    navigationItems={NAVIGATION_ITEMS}
                    activeTab={activeTab === "analytics" ? "about" : activeTab}
                    onTabChange={id => {
                        startTransition(() => {
                            setActiveTab(id)
                            window.location.hash = id
                        })
                    }}
                    className="sidebar"
                />
            </SC.SidebarWrapper>

            <SC.MainContent
                ref={mainContentRef}
                className="content options-scrollbar"
            >
                <OptionsContentHeader
                    title="译趣喵"
                    version={EXTENSION_INFO.version}
                    status={statusSummary}
                />
                {activeTab === "basic" && (
                    <SC.Hero aria-labelledby="sky-letter-title">
                        <SC.HeroBackdrop />
                        <SC.HeroShade aria-hidden="true" />
                        <SC.HeroMascot />
                        <SC.HeroCopy>
                            <SC.HeroEyebrow>
                                晴空来信 · SKY LETTER
                            </SC.HeroEyebrow>
                            <SC.HeroTitle id="sky-letter-title">
                                让每一种语言，都像来信般亲切。
                            </SC.HeroTitle>
                            <SC.HeroDescription>
                                在阅读、工作与探索之间，译趣喵替你把重要的话送到眼前。
                            </SC.HeroDescription>
                            <SC.HeroFooter>
                                <SC.HeroStatus title={statusSummary}>
                                    <SC.HeroStatusDot aria-hidden="true" />
                                    {statusSummary}
                                </SC.HeroStatus>
                                <SC.HeroAction
                                    type="button"
                                    onClick={() => {
                                        setActiveTab("translation")
                                        window.location.hash = "translation"
                                    }}
                                >
                                    查看翻译服务
                                </SC.HeroAction>
                            </SC.HeroFooter>
                        </SC.HeroCopy>
                    </SC.Hero>
                )}
                {activeTab === "basic" && (
                    <ReadingGuide
                        helpOnly
                        targetLanguage={config.targetLanguage}
                        onTargetLanguageChange={language =>
                            updateConfig({ targetLanguage: language })
                        }
                    />
                )}
                <ErrorBoundary
                    fallbackRender={ErrorFallback}
                    onError={error =>
                        captureExtensionException(error, {
                            feature: "options",
                            operation: "render",
                            pageUrl: location.href
                        })
                    }
                >
                    {renderContent()}
                </ErrorBoundary>
            </SC.MainContent>
            <button
                type="button"
                className="mewcat-curtain-handle"
                aria-label="滚动到底部"
                title="滚动到底部"
                onClick={() => {
                    const content = mainContentRef.current
                    if (content) {
                        content.scrollTo({ top: content.scrollHeight })
                    }
                }}
            >
                <span className="mewcat-curtain-ring" aria-hidden="true" />
            </button>
        </SC.Container>
    )
}

export default IndexOptions
