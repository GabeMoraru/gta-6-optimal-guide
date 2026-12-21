<!-- Settings: progress (current mission, story outcomes, counts), backup, the account (when the backend is on), Add to
     Home Screen (its demo, again), and about. -->
<script lang="ts">
  import appConfig from '../../../app.config.ts';
  import {account, signInWithGoogle, signOut, signOutAnyway} from '../../app/account.ts';
  import {
    currentStoryStep,
    preferencesDocument,
    progressDocument,
    setSpoilersShown,
  } from '../../app/progress.svelte.ts';
  import {canAddToHomeScreen} from '../../kit/platform.ts';
  import {pulse, rise} from '../../kit/transitions.ts';
  import {STEPS, STORY_STEPS, TROPHIES, shortTitle} from '../../model/guide.ts';
  import {countDone} from '../../model/story.ts';
  import Icon from '../parts/Icon.svelte';
  import {glideOnReflow} from '../parts/glideOnReflow.ts';
  import BackupGroup from '../parts/sheets/BackupGroup.svelte';
  import Switch from '../parts/sheets/Switch.svelte';
  import {openHomeScreenGuide, openStoryPicker} from './index.ts';

  const stepsDone = $derived(countDone(progressDocument.value, STEPS));
  const storyDone = $derived(countDone(progressDocument.value, STORY_STEPS));
  const homeScreenGuideLabel = canAddToHomeScreen() ? 'Add to Home Screen' : 'Home Screen guide';
  const trophiesEarned = $derived(TROPHIES.filter((trophy) => progressDocument.value.trophies[trophy.id]).length);
</script>

<div class="settings" {@attach glideOnReflow}>
  <p class="groupLabel">Progress</p>
  <ul class="group">
    <li>
      <button class="groupRow" id="openStoryPicker" onclick={openStoryPicker}>
        Current mission
        <span class="detail current" {@attach pulse(currentStoryStep().id)}>{shortTitle(currentStoryStep())}</span>
        <Icon name="chevron" />
      </button>
    </li>
    <li>
      <Switch
        id="showStoryOutcomes"
        label="Show story outcomes"
        detail="Off: outcomes stay under foil until you scratch them"
        checked={preferencesDocument.value.spoilersShown}
        onchange={setSpoilersShown}
      />
    </li>
    <li class="groupRow counts">
      <span><strong class="serial">{stepsDone.done}</strong>/{stepsDone.total} steps</span>
      <span><strong class="serial">{storyDone.done}</strong>/{storyDone.total} missions</span>
      <span><strong class="serial">{trophiesEarned}</strong>/{TROPHIES.length} trophies</span>
    </li>
  </ul>

  <BackupGroup />

  {#if account.available}
    <p class="groupLabel">Account</p>
    <ul class="group">
      <li>
        {#if account.signedIn}
          <div class="groupRow" {@attach pulse(account.signedIn)}>
            <Icon name="person" /><span class="email">{account.email}</span>
          </div>
        {/if}
      </li>
      <li>
        {#if account.signedIn}
          <button class="groupRow danger" id="signOut" disabled={account.busy} onclick={signOut}>Sign out</button>
        {:else}
          <button class="groupRow" id="signIn" disabled={account.busy} onclick={signInWithGoogle}>
            <Icon name="person" />Sign in with Google
            <span class="detail">Sync your devices</span>
          </button>
        {/if}
      </li>
    </ul>
    {#if account.message}
      <p class="message" role="status" in:rise>{account.message}</p>
    {/if}
    {#if account.signOutWouldLoseChanges}
      <ul class="group" in:rise>
        <li>
          <button class="groupRow danger" id="signOutAnyway" disabled={account.busy} onclick={signOutAnyway}>
            Sign out anyway
          </button>
        </li>
      </ul>
    {/if}
  {/if}

  <!-- always: in Safari it is the way to add the app; anywhere else (the Home Screen app, a desktop) the demo watched again -->
  <ul class="group">
    <li>
      <button class="groupRow" id="openHomeScreenGuide" onclick={openHomeScreenGuide}>
        <Icon name="share" />{homeScreenGuideLabel}<span class="detail"><Icon name="chevron" /></span>
      </button>
    </li>
  </ul>

  <p class="groupLabel">About</p>
  <ul class="group">
    <li class="groupRow">{appConfig.name}</li>
    <li class="groupRow about">
      Content compiled from PowerPyx, VGC, KeenGamer, GTA Boss, vice-city.app and others; map imagery © Rockstar Games.
      Not affiliated with Rockstar.
    </li>
  </ul>
</div>

<style>
  /* the sheet is printed on surface stock: its groups sit one layer up */
  .settings :global(.group) {
    background: var(--color-surface-raised);
  }
  .email {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .danger {
    color: var(--color-danger);
  }
  .message {
    margin: calc(var(--space-4) * -1) var(--space-4) var(--space-5);
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .detail {
    font: var(--font-callout);
    text-align: right;
  }
  .current {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-accent);
  }
  button.groupRow > :global(svg:last-child) {
    width: 16px;
    height: 16px;
    color: var(--color-text-faint);
  }
  .counts {
    justify-content: space-between;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .counts strong {
    font-size: var(--font-size-body);
    color: var(--color-text);
  }
  .about {
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
</style>
