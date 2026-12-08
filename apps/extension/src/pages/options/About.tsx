import { useAtom, useSetAtom } from "jotai"
import * as React from "react"

import { InfoDisplay, ToggleRow } from "@/components"
import { AuthorAnalyticsEntry } from "@/components/Analytics"
import { DeviceActivitySettings } from "@/components/DeviceActivitySettings"
import FeedbackButton from "@/components/FeedbackButton"
import GitHubIcon from "@/components/GitHubIcon"
import {
    OptionsCardGrid,
    OptionsPageIntro
} from "@/components/OptionsPageLayout"
import OptionsSection, { OptionsSectionNote } from "@/components/OptionsSection"
import { EXTENSION_INFO } from "@/constants"
import { configAtom, updateConfigAtom } from "@/state"

import * as SC from "./styles"

export const About: React.FC = () => {
    const [config] = useAtom(configAtom)

    const updateConfig = useSetAtom(updateConfigAtom)

    return (
        <SC.Page>
            <OptionsPageIntro
                scene="coast"
                icon="mail"
                title="关于译趣喵"
                description={EXTENSION_INFO.description}
            />
            <OptionsCardGrid>
                <OptionsSection
                    artwork="coast"
                    icon="mail"
                    title="扩展信息"
                    description="mewCat · 译趣喵，让每一页文字更容易理解。"
                >
                    <SC.Details>
                        <InfoDisplay
                            label="版本号"
                            value={EXTENSION_INFO.version}
                            type="version"
                        />
                        <div>
                            <p style={{ margin: "0 0 var(--space-2)" }}>作者</p>
                            <AuthorAnalyticsEntry
                                author={EXTENSION_INFO.author}
                            />
                        </div>
                    </SC.Details>
                    <SC.InfoActions>
                        <FeedbackButton />
                        <SC.RepositoryLink
                            href={EXTENSION_INFO.repositoryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="GitHub 仓库"
                            title="在新标签页打开 GitHub 仓库"
                        >
                            <GitHubIcon />
                        </SC.RepositoryLink>
                    </SC.InfoActions>
                </OptionsSection>
                <OptionsSection
                    artwork="archive"
                    icon="ledger"
                    title="本地缓存"
                    description="把译文留在本地，让重复阅读更顺畅。"
                >
                    <ToggleRow
                        title="启用本地缓存"
                        description="缓存翻译结果以提高性能"
                        checked={config.cacheEnabled !== false}
                        onChange={checked =>
                            updateConfig({ cacheEnabled: checked })
                        }
                    />
                    <OptionsSectionNote>
                        再次遇到相同内容时，可优先使用已有译文。
                    </OptionsSectionNote>
                </OptionsSection>
            </OptionsCardGrid>
            <DeviceActivitySettings />
            <OptionsSection
                title="陪你阅读的翻译工具"
                artwork="desk"
                icon="book"
            >
                <SC.ReadingFeatures>
                    <SC.FeatureList>
                        <div>
                            <dt>网页翻译</dt>
                            <dd>
                                在原网页中阅读译文，通过翻译服务设置选择语言与模型。
                            </dd>
                        </div>
                        <div>
                            <dt>划词翻译</dt>
                            <dd>选中需要理解的文字，按习惯设置触发方式。</dd>
                        </div>
                        <div>
                            <dt>图片翻译</dt>
                            <dd>
                                识别图片中的文字，使用配置的翻译服务阅读图片内容。
                            </dd>
                        </div>
                    </SC.FeatureList>
                    <SC.ReadingPortrait />
                </SC.ReadingFeatures>
            </OptionsSection>
        </SC.Page>
    )
}
