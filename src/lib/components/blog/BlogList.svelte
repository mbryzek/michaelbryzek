<script lang="ts">
  interface Props {
    items: string[];
  }

  let { items }: Props = $props();
</script>

<ul>
  <!-- Keyed by position: the items are free text that may repeat. -->
  <!-- svelte-vitals-disable-next-line correctness/each-index-key -->
  {#each items as item, i (i)}
    <li>{item}</li>
  {/each}
</ul>
