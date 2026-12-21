<!-- An iOS switch as a whole group row: the label, an optional detail line, and the knob. -->
<script lang="ts">
  let {
    id,
    label,
    detail,
    checked,
    onchange,
  }: {id: string; label: string; detail?: string; checked: boolean; onchange: (checked: boolean) => void} = $props();
</script>

<button class="groupRow switchRow" {id} role="switch" aria-checked={checked} onclick={() => onchange(!checked)}>
  <span class="label">
    {label}{#if detail}<span class="detailLine">{detail}</span>{/if}
  </span>
  <span class="track" aria-hidden="true"><span class="knob"></span></span>
</button>

<style>
  .label {
    flex: 1;
    display: grid;
    gap: 2px;
  }
  .detailLine {
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .track {
    flex: none;
    position: relative;
    width: 51px;
    height: 31px;
    border-radius: var(--radius-pill);
    background: var(--color-surface-pressed);
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 27px;
    height: 27px;
    border-radius: 50%;
    background: var(--color-text);
    box-shadow: var(--shadow-raised);
    transition: transform var(--duration-base) var(--ease-spring);
  }
  [aria-checked='true'] .track {
    background: var(--color-success);
    box-shadow: none;
  }
  [aria-checked='true'] .knob {
    transform: translateX(20px);
  }
</style>
