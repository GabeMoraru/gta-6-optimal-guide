<!-- The toast of kit/toasts.svelte.ts: slides up above the home indicator (and the keyboard), slides away. It holds
     still while the screen changes under it (its own view-transition-name). -->
<script lang="ts">
  import {dismissToast, toasts} from '../toasts.svelte.ts';
  import {rise} from '../transitions.ts';

  /** a toast on its way out gives up the name: two elements with one name would cancel a screen change meanwhile */
  const riseAwayUnnamed = (toast: HTMLElement, options: Parameters<typeof rise>[1]) => {
    toast.style.viewTransitionName = 'none';
    return rise(toast, options);
  };
</script>

{#key toasts.current?.id}
  {#if toasts.current}
    {@const shown = toasts.current}
    <div class="toast" role="status" in:rise|global={{y: 40}} out:riseAwayUnnamed|global={{y: 40, duration: 220}}>
      <span class="message">{shown.message}</span>
      {#if shown.actionLabel}
        <button
          class="action"
          id="toastAction"
          onclick={() => {
            shown.onAction?.();
            dismissToast(shown.id);
          }}
        >
          {shown.actionLabel}
        </button>
      {/if}
    </div>
  {/if}
{/key}

<style>
  .toast {
    position: fixed;
    left: calc(var(--space-4) + var(--safe-left));
    right: calc(var(--space-4) + var(--safe-right));
    bottom: calc(var(--bottom-clear) + var(--keyboard-inset, 0px) + var(--space-2));
    z-index: 300;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 52px;
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    border-radius: var(--radius-medium);
    background: color-mix(in srgb, var(--color-surface-raised) 90%, transparent);
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    backdrop-filter: blur(20px) saturate(1.4);
    box-shadow: var(--shadow-floating);
    font: var(--font-callout);
    view-transition-name: toast;
  }
  /* a screen change slides the page, not the toast: it stays where it is, live, and its old picture is dropped */
  ::view-transition-group(toast),
  ::view-transition-new(toast) {
    animation: none;
  }
  ::view-transition-old(toast) {
    display: none;
  }
  .message {
    flex: 1;
  }
  .action {
    min-height: var(--tap-min);
    padding: 0 var(--space-4);
    border: 0;
    border-radius: var(--radius-small);
    background: transparent;
    color: var(--color-accent);
    font: var(--font-headline);
  }
  .action:active {
    background: var(--color-surface-pressed);
  }
</style>
