<script>
  let { logo = "" } = $props();
</script>

{#if logo}
  <img class="logo" src={logo} alt="Build A Brand" />
{:else}
  <div class="word" aria-label="Build A Brand">Build A <span>Brand</span></div>
{/if}
