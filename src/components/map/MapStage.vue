<template>
  <div data-testid="map-stage" class="atlas-map-stage">
    <div class="atlas-map-stage-title min-w-0"><slot name="title" /></div>
    <div class="atlas-map-stage-toolbar min-w-0"><slot name="toolbar" /></div>
    <div class="atlas-map-stage-visual min-w-0"><slot /></div>
  </div>
</template>
