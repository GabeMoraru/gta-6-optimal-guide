<!-- Backup: export this device's progress as a file (the share sheet where there is one, else a download), and import
     one back (this app's backup or the Mac guide's progress.json). What came of either is said under the
     group: a restore can be undone there, a file that isn't a backup says why. -->
<script lang="ts">
  import {backupText, restoreBackup} from '../../../app/progress.svelte.ts';
  import {rise} from '../../../kit/transitions.ts';
  import Icon from '../Icon.svelte';

  let problem = $state('');
  let result = $state<{text: string; undo?: () => void} | null>(null);
  let fileInput: HTMLInputElement;

  async function exportBackup() {
    problem = '';
    result = null;
    const fileName = `leonida-route-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([backupText()], fileName, {type: 'application/json'});
    if (navigator.canShare?.({files: [file]})) {
      try {
        await navigator.share({files: [file], title: 'Leonida Route backup'});
      } catch (error) {
        // the player closed the share sheet: nothing to say
        if ((error as Error).name !== 'AbortError') problem = 'That didn’t share. Try again.';
      }
      return;
    }
    const url = URL.createObjectURL(file);
    const link = Object.assign(document.createElement('a'), {href: url, download: fileName});
    link.click();
    URL.revokeObjectURL(url);
    result = {text: 'Saved ' + fileName};
  }

  async function importBackup() {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    problem = '';
    result = null;
    try {
      const {stepsDone, undo} = restoreBackup(await file.text());
      result = {text: `Restored: ${stepsDone} steps done`, undo};
    } catch (error) {
      problem = error instanceof Error ? error.message : 'That file couldn’t be read.';
    }
  }
</script>

<p class="groupLabel">Backup</p>
<ul class="group">
  <li>
    <button class="groupRow" id="exportBackup" onclick={exportBackup}>
      <Icon name="upload" />Export progress<span class="detail">.json file</span>
    </button>
  </li>
  <li>
    <button class="groupRow" id="importBackup" onclick={() => fileInput.click()}>
      <Icon name="download" />Import a backup<span class="detail">or progress.json</span>
    </button>
    <!-- display: none: a hidden file input still opens from script, and it is never a tap target of its own -->
    <input
      hidden
      type="file"
      accept=".json,application/json"
      tabindex="-1"
      aria-hidden="true"
      bind:this={fileInput}
      onchange={importBackup}
    />
  </li>
</ul>
{#if problem}
  <p class="outcome problem" role="alert" in:rise out:rise>{problem}</p>
{/if}
{#if result}
  {const {text, undo} = $derived(result)}
  <p class="outcome" id="backupResult" role="status" in:rise out:rise>
    {text}
    {#if undo}
      <button
        class="linkButton"
        id="undoRestore"
        onclick={() => {
          undo();
          result = null;
        }}
      >
        Undo
      </button>
    {/if}
  </p>
{/if}

<style>
  .detail {
    font: var(--font-callout);
  }
  .outcome {
    margin: calc(var(--space-4) * -1) var(--space-4) var(--space-5);
    font: var(--font-callout);
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
  .outcome.problem {
    color: var(--color-danger);
  }
  .outcome .linkButton {
    min-width: var(--tap-min);
  }
</style>
