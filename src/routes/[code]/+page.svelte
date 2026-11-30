<script>
  import Brand from "#lib/components/Brand.svelte";
  import ProjectCard from "#lib/components/ProjectCard.svelte";
  import { fmtDateTime } from "#lib/format.js";

  let { data } = $props();
  const c = $derived(data.client);
  const inProduction = $derived(c.active.filter((p) => p.stage === "production").length);
  const shipping = $derived(c.active.filter((p) => p.stage === "shipping").length);
  const endsWithPunct = $derived(/[.!?]$/.test(c.name));
</script>

<svelte:head><title>{c.name} · Build A Brand project tracker</title></svelte:head>

<main class="wrap">
  <Brand logo={data.logo} />
  <div style="margin-top:14px"><span class="pill">Project tracker</span></div>
  <h1 class="blk">{c.name}{endsWithPunct ? "" : "."} <span>Your orders.</span></h1>
  <p class="lead">Here's where every order stands. Updated {fmtDateTime(data.builtAt, data.timeZone)}.</p>
  {#if data.demo}<div class="banner">Test data for review. Not a real client.</div>{/if}

  <section class="glance" aria-label="At a glance">
    <div><b>{c.active.length}</b>In progress</div>
    <div><b>{inProduction}</b>In production</div>
    <div><b>{shipping}</b>Shipping</div>
    <div><b>{c.completed.length}</b>Recently delivered</div>
  </section>

  <h2 class="blk">In progress</h2>
  {#each c.active as project, i (i)}
    <ProjectCard {project} timeZone={data.timeZone} today={data.today} />
  {:else}
    <div class="empty">No orders in progress right now.</div>
  {/each}

  {#if c.completed.length}
    <h2 class="blk">Recently delivered</h2>
    {#each c.completed as project, i (i)}
      <ProjectCard {project} timeZone={data.timeZone} today={data.today} />
    {/each}
  {/if}

  <p class="fine">Questions about an order? Message your Build A Brand project manager.
    Keep this link private. Anyone with it can see this page.</p>
</main>
