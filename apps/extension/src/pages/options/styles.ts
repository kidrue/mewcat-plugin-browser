import styled from "styled-components"

import OptionsSection from "@/components/OptionsSection"
import {
    SkyBackdrop,
    SkyMascot,
    SkyReadingPortrait
} from "@/components/SkyArtwork"
import { hideScrollBar } from "@/styles/scroll"

export const Container = styled.div`
    width: 100%;
    height: 100vh;
    display: flex;
    background: var(--bg-primary);
    font-family: var(--font-family);
    color: var(--text-primary);

    @media (max-width: 900px) {
        flex-direction: column;
    }
`

export const SidebarWrapper = styled.div`
    flex-shrink: 0;
`

export const MainContent = styled.main`
    flex: 1;
    min-width: 0;
    min-height: 0;
    padding: var(--space-7) var(--space-8) var(--space-10);
    overflow-y: auto;
    background: var(--bg-primary);
    position: relative;
    ${hideScrollBar}

    @media (max-width: 900px) {
        padding: var(--space-5) var(--space-5) var(--space-8);
    }
`

export const Hero = styled.section`
    position: relative;
    isolation: isolate;
    min-height: 130px;
    margin-bottom: var(--space-5);
    overflow: hidden;
    border: 1px solid var(--border-color);
    border-radius: 24px;
    background: var(--bg-secondary);
    box-shadow: var(--shadow-lg);

    @media (max-width: 700px) {
        min-height: 130px;
    }
`

export const HeroBackdrop = styled(SkyBackdrop)`
    position: absolute;
    z-index: 0;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
`

export const HeroShade = styled.div`
    position: absolute;
    z-index: 1;
    inset: 0;
    background:
        linear-gradient(
            90deg,
            rgba(242, 248, 254, 0.98) 0%,
            rgba(242, 248, 254, 0.9) 38%,
            rgba(242, 248, 254, 0.16) 82%
        ),
        linear-gradient(0deg, rgba(32, 59, 87, 0.1), transparent 45%);
`

export const HeroMascot = styled(SkyMascot)`
    position: absolute;
    z-index: 2;
    right: 4%;
    bottom: -2%;
    height: 96%;
    width: auto;
    filter: drop-shadow(0 16px 20px rgba(32, 59, 87, 0.16));

    @media (max-width: 700px) {
        right: -10%;
        height: 82%;
        opacity: 0.46;
    }
`

export const HeroCopy = styled.div`
    position: relative;
    z-index: 3;
    max-width: 600px;
    padding: 20px 24px;

    @media (max-width: 700px) {
        padding: 16px;
    }
`

export const HeroEyebrow = styled.span`
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--primary-color);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.16em;

    &::before {
        content: "";
        width: 8px;
        height: 8px;
        border-radius: var(--radius-full);
        background: var(--stamp-yellow);
        box-shadow: 0 0 0 4px var(--warning-bg);
    }
`

export const HeroTitle = styled.h2`
    max-width: 520px;
    margin: 8px 0;
    color: var(--text-primary);
    font-family: var(--font-display);
    font-size: clamp(18px, 2vw, 24px);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.04em;
    line-height: 1.28;
`

export const HeroDescription = styled.p`
    max-width: 450px;
    margin: 0;
    color: var(--text-secondary);
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
`

export const HeroFooter = styled.div`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-top: 12px;
`

export const HeroStatus = styled.span`
    display: inline-flex;
    align-items: center;
    max-width: min(100%, 320px);
    gap: var(--space-2);
    overflow: hidden;
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    text-overflow: ellipsis;
    white-space: nowrap;
`

export const HeroStatusDot = styled.span`
    width: 7px;
    height: 7px;
    flex: none;
    border-radius: var(--radius-full);
    background: var(--success);
    box-shadow: 0 0 0 4px var(--success-bg);
`

export const HeroAction = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 38px;
    padding: var(--space-2) var(--space-4);
    border: 1px solid var(--primary-color);
    border-radius: var(--radius-md);
    background: var(--primary-color);
    color: var(--text-inverse);
    cursor: pointer;
    font: inherit;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    transition:
        background var(--transition-fast),
        transform var(--transition-fast),
        box-shadow var(--transition-fast);

    &:hover {
        background: var(--primary-hover);
        box-shadow: var(--shadow-primary-sm);
    }

    &:active {
        transform: translateY(1px);
    }
`

export const Page = styled.div`
    display: grid;
    gap: var(--space-6);

    > * {
        min-width: 0;
        margin-bottom: 0;
    }
`

export const Details = styled.div`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);

    > * {
        min-width: 0;
        margin-bottom: 0;
        overflow-wrap: anywhere;
    }

    @media (max-width: 560px) {
        grid-template-columns: 1fr;
    }
`

export const RepositoryLink = styled.a`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-1);
    color: var(--primary-color);

    &:hover {
        color: var(--primary-hover);
    }

    &:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 4px;
        border-radius: var(--radius-sm);
    }
`

export const InfoActions = styled.div`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-4);
    margin-top: var(--space-4);
`

export const ReadingFeatures = styled.div`
    display: grid;
    grid-template-columns: minmax(0, 1fr) 172px;
    gap: var(--space-6);
    align-items: center;

    @media (max-width: 760px) {
        grid-template-columns: minmax(0, 1fr);
    }
`

export const ReadingPortrait = styled(SkyReadingPortrait)`
    width: 172px;
    height: 200px;
    object-fit: cover;
    object-position: center 24%;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-xl);

    @media (max-width: 760px) {
        display: none;
    }
`

export const FeatureList = styled.dl`
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-6);
    margin: 0;

    > div {
        min-width: 0;
    }

    > div + div {
        padding-left: var(--space-6);
        border-left: 1px solid var(--border-light);
    }

    dt {
        margin-bottom: var(--space-2);
        color: var(--text-primary);
        font-weight: var(--font-weight-semibold);
    }

    dd {
        margin: 0;
        color: var(--text-secondary);
        line-height: var(--line-height-relaxed);
        font-size: var(--font-size-sm);
    }

    @media (max-width: 760px) {
        grid-template-columns: 1fr;

        > div + div {
            padding-left: 0;
            padding-top: var(--space-5);
            border-left: 0;
            border-top: 1px solid var(--border-light);
        }
    }
`

export const ModelListContainer = styled.div`
    display: grid;
    grid-template-columns: minmax(230px, 280px) minmax(0, 1fr);
    align-items: start;
    gap: var(--space-5);
    margin-bottom: var(--space-5);

    > * {
        min-width: 0;
    }

    /* 窄屏放弃左右分栏：目录在上、配置在下 */
    @media (max-width: 1100px) {
        grid-template-columns: minmax(0, 1fr);
        gap: var(--space-4);
    }
`

export const ModelDirectory = styled(OptionsSection)`
    margin-bottom: 0;
`

export const PromptInput = styled.textarea`
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    font: inherit;
    color: var(--text-primary);
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: var(--space-2) var(--space-3);
`

export const ModelSearchInput = styled.input`
    width: 100%;
    height: 36px;
    margin-bottom: var(--space-3);
    padding: 0 var(--space-3);
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    color: var(--text-primary);
    font-family: var(--font-family);
    font-size: var(--font-size-sm);
    transition: all var(--transition-fast);

    &::placeholder {
        color: var(--text-tertiary);
    }

    &:hover {
        border-color: var(--gray-400);
    }

    &:focus {
        outline: none;
        border-color: var(--primary-color);
        box-shadow: 0 0 0 3px var(--seal-ring);
    }
`

export const EmptyModelSearchResult = styled.div`
    padding: var(--space-4) var(--space-3);
    border-radius: var(--radius-md);
    background: var(--bg-tertiary);
    color: var(--text-secondary);
    font-size: var(--font-size-sm);
    text-align: center;
`

export const ModelList = styled.div`
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    max-height: 540px;
    overflow: auto;
    padding: 2px;
    ${hideScrollBar}

    @media (max-width: 1100px) {
        max-height: 240px;
    }
`

export const ModelConfigContainer = styled.div`
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    overflow-wrap: anywhere;

    > section {
        margin-bottom: 0;
    }
`

export const ModelHeader = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: var(--space-3);
    gap: var(--space-4);
`

export const ModelHeaderContent = styled.div`
    flex: 1;
    min-width: 0;
`

export const ModelHeaderActions = styled.div`
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-shrink: 0;
    padding-top: 2px;
`

export const ModelTitle = styled.h3`
    margin: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--text-primary);
    overflow-wrap: anywhere;
`

export const ModelDescription = styled.p`
    margin: var(--space-2) 0 0 0;
    font-size: var(--font-size-sm);
    color: var(--text-secondary);
    line-height: var(--line-height-normal);
`

export const ConfigForm = styled.div`
    display: flex;
    flex-direction: column;
    min-width: 0;
`

export const SourceToggleGroup = styled.div`
    display: inline-flex;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    overflow: hidden;
`

export const SourceToggleButton = styled.button<{ $active: boolean }>`
    min-height: 36px;
    padding: var(--space-2) var(--space-4);
    border: none;
    background: ${p =>
        p.$active ? "var(--primary-color)" : "var(--bg-secondary)"};
    color: ${p => (p.$active ? "var(--text-inverse)" : "var(--text-primary)")};
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    cursor: pointer;
    transition: all var(--transition-fast);

    &:hover {
        background: ${p =>
            p.$active ? "var(--primary-hover)" : "var(--gray-100)"};
    }

    &:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -3px;
    }

    & + & {
        border-left: 1px solid var(--border-color);
    }
`

export const RoleHelperText = styled.div`
    margin-top: var(--space-2);
    font-size: var(--font-size-xs);
    color: var(--text-tertiary);
    line-height: var(--line-height-normal);
`

export const LoadingSpinner = styled.div`
    display: inline-block;
    width: 14px;
    height: 14px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: var(--radius-full);
    border-top-color: white;
    animation: spin 0.6s linear infinite;

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }
`
