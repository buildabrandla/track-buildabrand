<script>
  import { STAGES, stageIndex } from "#lib/stages.js";
  import { fmtDate } from "#lib/format.js";
  import Steps from "./Steps.svelte";

  let { project, timeZone, today } = $props();
  const label = $derived(STAGES[stageIndex(project.stage)].label);
  // A target date that has already passed is hidden rather than shown as missed.
  const showDate = $derived(
    project.stage !== "delivered" && project.targetDelivery && project.targetDelivery >= today,
  );
</script>

<article class="card">
  <div class="top">
    <h3 class="name blk">{project.name}</h3>
    <span class="pill">{label}</span>
  </div>
  {#if project.note}<div class="note">{project.note}</div>{/if}
  <Steps stage={project.stage} />
  {#if showDate}
    <div class="date"><div>Target delivery</div><b>{fmtDate(project.targetDelivery, timeZone)}</b></div>
  {/if}
</article>
