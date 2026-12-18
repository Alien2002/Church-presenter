<script lang="ts">
    // scripture template for the screens, in the workspace (the drawer has the same in ScriptureInfo)
    import { activeEdit, activePage, activeStyle, outputs, scriptureSettings, settingsTab, styles, templates } from "../../../stores"
    import { translateText } from "../../../utils/language"
    import { getAllNormalOutputs, getFirstActiveOutput } from "../../helpers/output"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import MaterialPopupButton from "../../inputs/MaterialPopupButton.svelte"

    // an output style can set its own scripture template (only used with one output)
    $: styleId = getFirstActiveOutput($outputs)?.style || ""
    $: onlyOneNormalOutput = countNormalOutputs($outputs) === 1
    // reads the outputs store itself: the argument only re-runs it when the outputs change
    const countNormalOutputs = (_updater: any) => getAllNormalOutputs().length
    $: styleScriptureTemplate = onlyOneNormalOutput ? $styles[styleId]?.templateScripture || "" : ""

    $: templateId = styleScriptureTemplate || $scriptureSettings.template || "scripture"
    $: template = $templates[templateId]
    $: isDefault = typeof templateId === "string" ? templateId.includes("scripture") && !templateId.includes("LT") : false

    function setTemplate(id: string) {
        scriptureSettings.update((a) => {
            a.template = id
            return a
        })
    }

    function editTemplate() {
        if (styleScriptureTemplate) {
            activeStyle.set(styleId)
            settingsTab.set("styles")
            activePage.set("settings")
            return
        }

        activeEdit.set({ type: "template", id: templateId, items: [] })
        activePage.set("edit")
    }
</script>

<div class="template">
    <!-- same id as the drawer: the picker lists the default template for the number of Bible versions -->
    <MaterialPopupButton id="scripture_drawer" label="info.template" disabled={!!styleScriptureTemplate} value={templateId} name={template?.name || ""} popupId="select_template" icon="templates" on:change={(e) => setTemplate(e.detail)} allowEmpty={!isDefault} />
    {#if template || styleScriptureTemplate}
        <MaterialButton title={translateText(styleScriptureTemplate ? "scripture.template_from_style" : "scripture.edit_template")} icon="edit" on:click={editTemplate} />
    {/if}
</div>

<style>
    .template {
        display: flex;
        align-items: stretch;
        border-bottom: 2px solid var(--primary-lighter);
    }
    .template :global(.textfield) {
        flex: 1;
        min-width: 0;
    }
</style>
