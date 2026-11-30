<script>
  import Brand from "#lib/components/Brand.svelte";
  let { data } = $props();
</script>

<svelte:head><title>Build A Brand · Project tracker</title></svelte:head>

<main class="wrap">
  <Brand logo={data.logo} />
  <div style="margin-top:14px"><span class="pill">Project tracker</span></div>
  <h1 class="blk">Track your <span>order.</span></h1>
  <p class="lead">Open the personal link your project manager sent you to see where your orders are.
    Link not working? Ask your project manager for a new one.</p>
</main>
