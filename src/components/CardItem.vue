<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Component } from 'vue'
import CardDrawSvg from './CardDrawSvg.vue'
import CrossedSwordsSvg from './CrossedSwordsSvg.vue'
import LightningSvg from './LightningSvg.vue'
import ScarabSvg from './ScarabSvg.vue'
import SplitArrowsSvg from './SplitArrowsSvg.vue'
import SpikesSvg from './SpikesSvg.vue'
import {
  isEntity,
  type Card,
  type CardIconId,
  type IllustrationId,
  type PlayableCard,
  type RulesCard,
} from '@/utils/cards'
import { useTilt, type TiltOptions } from '@/composables/useTilt'

interface Props {
  /** The card to display - can be either a playable card or rules card */
  card: Card
  /** Tilt effect options - pass a TiltOptions object to enable tilt */
  tilt?: TiltOptions
}

const props = defineProps<Props>()

const cardRef = ref<HTMLElement | null>(null)

// Initialize tilt if options are provided
if (props.tilt) {
  useTilt(cardRef, props.tilt)
}

// Type guards to safely access card-type-specific properties
function isRulesCard(card: Card): card is RulesCard {
  return card.type === 'rules'
}

function isPlayableCard(card: Card): card is PlayableCard {
  return card.type === 'playable'
}

const defaultGradient: [string, string] = ['#1077d2', '#093153ff']
const defaultIcon: CardIconId = 'scarab'

const cardIcons: Record<CardIconId, Component> = {
  'card-draw': CardDrawSvg,
  'crossed-swords': CrossedSwordsSvg,
  lightning: LightningSvg,
  scarab: ScarabSvg,
  'split-arrows': SplitArrowsSvg,
  spikes: SpikesSvg,
}

const illustrationUrls: Record<IllustrationId, string> = {}

const cardStyle = computed(() => {
  const gradient = props.card.art?.gradient ?? defaultGradient
  return {
    '--card-gradient-start': gradient[0],
    '--card-gradient-end': gradient[1],
  }
})

const illustrationUrl = computed(() => {
  const art = props.card.art
  return art?.kind === 'illustration' ? illustrationUrls[art.image] : undefined
})

const iconArt = computed(() => {
  const art = props.card.art
  return art?.kind === 'icon' ? art : undefined
})

const cardIconComponent = computed(() => cardIcons[iconArt.value?.image ?? defaultIcon])

const svgProps = computed(() => ({
  cardId: props.card.id,
  fillGradient: iconArt.value?.fillGradient,
  borderColor: iconArt.value?.borderColor ?? '#000',
  borderWidth: iconArt.value?.borderWidth ?? 2,
  shadow: iconArt.value?.shadow ?? true,
}))
</script>

<template>
  <div
    ref="cardRef"
    :class="['card-container', { 'card-entity': isPlayableCard(card) && isEntity(card) }]"
    :style="cardStyle"
  >
    <div class="card-background">
      <div class="card-name">{{ card.name }}</div>
      <div class="card-content">
        <div v-if="isRulesCard(card)" class="rules-info">
          <div class="section deck-limit">
            <div class="deck-size">
              <span>Deck Size:</span>
              <span
                >{{
                  card.deckLimits.size[0] === card.deckLimits.size[1]
                    ? card.deckLimits.size[0]
                    : `${card.deckLimits.size[0]}-${card.deckLimits.size[1]}`
                }}
                Cards</span
              >
            </div>
          </div>
          <div class="section turn-structure">
            <div class="turn-structure">
              <span>Turn:</span>
              <span>Draw 2, Play 1</span>
            </div>
          </div>
          <div class="section end-conditions">
            <div class="end-conditions">
              <span>Game End:</span>
              <span>1 Round</span>
            </div>
          </div>
        </div>
        <template v-else>
          <div class="card-image">
            <img
              v-if="illustrationUrl"
              class="card-illustration"
              :src="illustrationUrl"
              alt=""
              draggable="false"
            />
            <component v-else :is="cardIconComponent" v-bind="svgProps" />
          </div>
          <div v-if="isPlayableCard(card)" class="card-description">{{ card.description }}</div>
        </template>
      </div>
    </div>
    <div v-if="card.attack !== undefined" class="card-stat card-attack">{{ card.attack }}</div>
    <div v-if="card.defense !== undefined" class="card-stat card-defense">{{ card.defense }}</div>
  </div>
</template>
