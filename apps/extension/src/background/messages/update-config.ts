import { equals, mergeDeepRight } from "ramda"

import { storage } from "#imports"

import { STORAGE_NAMES, toWxtSyncStorageKey } from "@/constants/storage"
import type { ConfigUpdateRequest } from "@/messaging/protocol"
import { defaultExtensionConfig } from "@/state/constants"
import { normalizeStoredConfig } from "@/state/translationService"
import { chromeStorageAdapter } from "@/state/util"
import type { BaseModel } from "@/types"
import type { ExtensionConfig } from "@/types/config"
import { CustomSelectionActionSchema } from "@/types/extensionConfigSchema"

// All contexts share this queue in the worker. Read persistence inside the
// queue, including after a worker restart; never trust a caller's snapshot.
let pendingWrite: Promise<unknown> = Promise.resolve()

function enqueueConfigWrite(
    operation: () => Promise<ExtensionConfig>
): Promise<ExtensionConfig> {
    const pending = pendingWrite.catch(() => undefined).then(operation)
    pendingWrite = pending
    return pending
}

async function readConfig() {
    const stored = await chromeStorageAdapter.getItem(
        "extension-config",
        defaultExtensionConfig
    )
    return {
        stored,
        current: normalizeStoredConfig(stored, defaultExtensionConfig)
    }
}

function updateSelectionAction(
    current: ExtensionConfig,
    request: Extract<ConfigUpdateRequest, { type: "selection-action" }>
): ExtensionConfig {
    const previous =
        request.previous && CustomSelectionActionSchema.parse(request.previous)
    const next = request.next && CustomSelectionActionSchema.parse(request.next)
    const id = previous?.id ?? next?.id
    const actions = current.selectionActions ?? []
    if (
        !id ||
        (next && next.id !== id) ||
        !equals(actions.find(item => item.id === id) ?? null, previous)
    ) {
        throw new Error("动作已变更，请重新打开编辑。")
    }
    const selectionActions = !next
        ? actions.filter(item => item.id !== id)
        : previous
          ? actions.map(item => (item.id === id ? next : item))
          : [...actions, next]
    return { ...current, selectionActions }
}

export function handleUpdateConfig(
    request: ConfigUpdateRequest
): Promise<ExtensionConfig> {
    return enqueueConfigWrite(async () => {
        const { stored, current } = await readConfig()
        const updated =
            request.type === "selection-action"
                ? updateSelectionAction(current, request)
                : request.type === "patch"
                  ? mergeDeepRight(current, request.updates)
                  : {
                        ...current,
                        aiModelList: current.aiModelList.map(model =>
                            model.id === request.updates.id
                                ? (mergeDeepRight(
                                      model,
                                      request.updates
                                  ) as BaseModel)
                                : model
                        )
                    }
        const next = normalizeStoredConfig(updated, defaultExtensionConfig)
        if (!equals(stored, next)) {
            await chromeStorageAdapter.setItem("extension-config", next)
        }
        return next
    })
}

export function migrateRequestConcurrency(): Promise<ExtensionConfig> {
    return enqueueConfigWrite(async () => {
        const migrationKey = toWxtSyncStorageKey(
            STORAGE_NAMES.requestConcurrencyMigration
        )
        const version = await storage.getItem<number>(migrationKey)
        const { current } = await readConfig()
        if (
            typeof version === "number" &&
            Number.isFinite(version) &&
            version >= 1
        ) {
            return current
        }
        // Keep this one-time target independent of defaults in future releases.
        const next = { ...current, maxRequestsPerSecond: 8 }
        // Both keys use sync storage, so WXT persists them in one storage.sync.set.
        // A separate key survives configuration writes from older clients.
        await storage.setItems([
            {
                key: toWxtSyncStorageKey(STORAGE_NAMES.extensionConfig),
                value: next
            },
            { key: migrationKey, value: 1 }
        ])
        return next
    })
}
