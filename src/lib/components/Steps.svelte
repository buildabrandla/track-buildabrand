<script>
  import { STAGES, stageIndex } from "#lib/stages.js";
  let { stage } = $props();
  const current = $derived(stageIndex(stage));
  const delivered = $derived(stage === "delivered");
</script>

<ol class="steps" aria-label="Project progress" style="--steps:{STAGES.length}">
  {#each STAGES as s, i (s.key)}
    <li
      class={delivered || i < current ? "done" : i === current ? "current" : ""}
      aria-current={i === current ? "step" : undefined}
    >{s.label}</li>
  {/each}
</ol>
