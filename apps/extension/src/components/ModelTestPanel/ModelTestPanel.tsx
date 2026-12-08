import React, { useCallback } from "react"

import Button from "@/components/Button"
import { translateModelBatch } from "@/features/translation-services"
import { AiRole } from "@/types"

import * as SC from "./styles"
import type { ModelTestPanelProps, ModelTestResult, TestSummary } from "./types"

export const ModelTestPanel: React.FC<ModelTestPanelProps> = ({
    testText = "Hello, world!",
    targetLang = "zh-CN",
    modelList,
    onTestStart,
    onTestComplete
}) => {
    const [testing, setTesting] = React.useState(false)
    const [progress, setProgress] = React.useState(0)
    const [current, setCurrent] = React.useState(0)
    const [total, setTotal] = React.useState(0)
    const [results, setResults] = React.useState<ModelTestResult[]>([])

    const testAllModels = useCallback(
        async (
            text: string,
            onProgress: (
                result: ModelTestResult,
                currentIndex: number,
                totalCount: number
            ) => void
        ): Promise<ModelTestResult[]> => {
            if (modelList && modelList.length > 0) {
                const testResults: ModelTestResult[] = []
                for (let i = 0; i < modelList.length; i++) {
                    const model = modelList[i]
                    const startTime = Date.now()
                    let result: ModelTestResult
                    try {
                        const translatedText = await translateModelBatch(
                            model,
                            [{ role: "user", content: text }],
                            targetLang,
                            { aiRole: AiRole.DEFAULT }
                        )
                        result = {
                            model: model.params.modelName,
                            modelName: model.name,
                            success: true,
                            translatedText,
                            duration: Date.now() - startTime
                        }
                    } catch (error) {
                        result = {
                            model: model.params.modelName,
                            modelName: model.name,
                            success: false,
                            error:
                                error instanceof Error
                                    ? error.message
                                    : "未知错误",
                            duration: Date.now() - startTime
                        }
                    }
                    testResults.push(result)
                    onProgress(result, i + 1, modelList.length)
                }
                return testResults
            }

            return []
        },
        [modelList, targetLang]
    )

    const handleTest = useCallback(async () => {
        setTesting(true)
        setProgress(0)
        setCurrent(0)
        setTotal(0)
        setResults([])
        onTestStart?.()

        const testResults = await testAllModels(
            testText,
            (result, currentIndex, totalCount) => {
                setResults(prev => [...prev, result])
                setCurrent(currentIndex)
                setTotal(totalCount)
                setProgress((currentIndex / totalCount) * 100)
            }
        )

        setTesting(false)
        onTestComplete?.(testResults)
    }, [onTestComplete, onTestStart, testAllModels, testText])

    const generateTestSummary = useCallback(
        (results: ModelTestResult[]): TestSummary => {
            return {
                total: results.length,
                success: results.filter(r => r.success).length,
                failed: results.length - results.filter(r => r.success).length,
                averageDuration:
                    results.reduce((acc, r) => acc + (r.duration || 0), 0) /
                    results.length,
                fastestModel: results.reduce(
                    (fastest, current) => {
                        if (
                            !fastest ||
                            (current.duration &&
                                current.duration < fastest.duration)
                        ) {
                            return current
                        }
                        return fastest
                    },
                    null as ModelTestResult | null
                ),
                slowestModel: results.reduce(
                    (slowest, current) => {
                        if (
                            !slowest ||
                            (current.duration &&
                                current.duration > slowest.duration)
                        ) {
                            return current
                        }
                        return slowest
                    },
                    null as ModelTestResult | null
                )
            }
        },
        []
    )

    const summary = results.length > 0 ? generateTestSummary(results) : null

    return (
        <SC.Container>
            <Button onClick={handleTest} disabled={testing} type="primary">
                {testing ? "测试中..." : "一键测试所有模型"}
            </Button>

            {testing && (
                <>
                    <SC.ProgressBar>
                        <SC.ProgressFill progress={progress} />
                    </SC.ProgressBar>
                    <SC.ProgressText>
                        正在测试: {current} / {total}
                    </SC.ProgressText>
                </>
            )}
            {summary && (
                <SC.Summary>
                    <SC.SummaryItem>
                        <SC.SummaryLabel>总模型数</SC.SummaryLabel>
                        <SC.SummaryValue type="normal">
                            {summary.total}
                        </SC.SummaryValue>
                    </SC.SummaryItem>
                    <SC.SummaryItem>
                        <SC.SummaryLabel>成功</SC.SummaryLabel>
                        <SC.SummaryValue type="success">
                            {summary.success}
                        </SC.SummaryValue>
                    </SC.SummaryItem>
                    <SC.SummaryItem>
                        <SC.SummaryLabel>失败</SC.SummaryLabel>
                        <SC.SummaryValue type="error">
                            {summary.failed}
                        </SC.SummaryValue>
                    </SC.SummaryItem>
                    <SC.SummaryItem>
                        <SC.SummaryLabel>平均耗时</SC.SummaryLabel>
                        <SC.SummaryValue type="normal">
                            {summary.averageDuration.toFixed(0)}ms
                        </SC.SummaryValue>
                    </SC.SummaryItem>
                    {summary.fastestModel && (
                        <SC.SummaryItem>
                            <SC.SummaryLabel>最快模型</SC.SummaryLabel>
                            <SC.SummaryValue type="normal">
                                {summary.fastestModel.modelName}
                            </SC.SummaryValue>
                        </SC.SummaryItem>
                    )}
                </SC.Summary>
            )}

            {results.length > 0 && (
                <SC.ResultsContainer>
                    {results.map(result => (
                        <SC.ResultItem
                            key={result.model}
                            success={result.success}
                        >
                            <SC.ResultLeft>
                                <SC.ModelName>{result.modelName}</SC.ModelName>
                                {result.success ? (
                                    <SC.ResultText>
                                        {result.translatedText}
                                    </SC.ResultText>
                                ) : (
                                    <SC.ErrorText>{result.error}</SC.ErrorText>
                                )}
                            </SC.ResultLeft>
                            <SC.ResultRight>
                                <SC.StatusBadge success={result.success}>
                                    {result.success ? "成功" : "失败"}
                                </SC.StatusBadge>
                                {result.duration !== undefined && (
                                    <SC.Duration>
                                        {result.duration}ms
                                    </SC.Duration>
                                )}
                            </SC.ResultRight>
                        </SC.ResultItem>
                    ))}
                </SC.ResultsContainer>
            )}
        </SC.Container>
    )
}
