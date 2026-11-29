<script lang="ts">
  export interface ItemWithTitle {
    title: string;
    content: string;
  }

  interface Props {
    items: ItemWithTitle[];
  }

  let { items }: Props = $props();
</script>

<ul>
  <!-- Keyed by position: no field of an item is unique by construction. -->
  <!-- svelte-vitals-disable-next-line correctness/each-index-key -->
  {#each items as item, i (i)}
    <li>
      <span class="title">{item.title}</span>
      <span>{item.content}</span>
    </li>
  {/each}
</ul>

<style>
  li {
    margin-bottom: var(--space-3);
  }
  .title {
    display: block;
    font-weight: var(--fw-semibold);
    color: var(--text);
    margin-bottom: 2px;
  }
</style>
