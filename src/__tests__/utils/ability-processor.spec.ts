import { describe, it, expect } from 'vitest'
import {
  matchesTrigger,
  findMatchingAbilities,
  canActivate,
  handleCommand,
  resolveChoice,
} from '../../utils/ability-processor'
import type { Ability, EventTrigger } from '../../utils/ability'
import {
  doubleChoice,
  isAsset,
  isEntity,
  type CardInstance,
  type PlayableCard,
} from '../../utils/cards'
import type {
  CardPlayEvent,
  CardDrawEvent,
  TurnStartEvent,
  CardActivateEvent,
} from '../../utils/event'
import { Resource } from '../../utils/resource'
import { createTestRun, createTestGameState } from './commands/shared'

const ADD_POINT_COMMAND = {
  type: 'update-resource' as const,
  params: { resource: Resource.POINTS, delta: 1 },
}

const EMPTY_PILES = { drawPile: [], hand: [], board: [], discardPile: [] }

const CARD: CardInstance = {
  type: 'playable',
  id: 'score',
  name: 'Test Card',
  description: 'A test card',
  cost: 0,
  abilities: [],
  art: { kind: 'icon', gradient: ['#000', '#fff'], image: 'scarab' },
  instanceId: 'card-1',
}

const PLAY_EVENT: CardPlayEvent = {
  type: 'card-play',
  cardId: 'score',
  instanceId: 'card-1',
  turn: 1,
  round: 1,
}

const TURN_START_EVENT: TurnStartEvent = {
  type: 'turn-start',
  turn: 1,
  round: 1,
}

const ACTIVATE_EVENT: CardActivateEvent = {
  type: 'card-activate',
  cardId: 'score',
  instanceId: 'card-1',
  abilityIndex: 0,
  turn: 1,
  round: 1,
}

function createCard(overrides: Partial<PlayableCard> & { instanceId: string }): CardInstance {
  return {
    type: 'playable',
    id: 'test-card',
    name: 'Test Card',
    description: 'A test card',
    cost: 0,
    abilities: [],
    art: { kind: 'icon', gradient: ['#000', '#fff'], image: 'scarab' },
    ...overrides,
  } as CardInstance
}

function createCardPlayEvent(
  instanceId: string,
  cardId: string = 'test-card',
  turn: number = 1,
  round: number = 1,
): CardPlayEvent {
  return {
    type: 'card-play',
    cardId: cardId as CardPlayEvent['cardId'],
    instanceId,
    turn,
    round,
  }
}

function createCardDrawEvent(
  instanceId: string,
  cardId: string = 'test-card',
  turn: number = 1,
  round: number = 1,
): CardDrawEvent {
  return {
    type: 'card-draw',
    cardId: cardId as CardDrawEvent['cardId'],
    instanceId,
    turn,
    round,
  }
}

function createCardActivateEvent(
  instanceId: string,
  abilityIndex: number = 0,
  cardId: string = 'test-card',
  turn: number = 1,
  round: number = 1,
): CardActivateEvent {
  return {
    type: 'card-activate',
    cardId: cardId as CardActivateEvent['cardId'],
    instanceId,
    abilityIndex,
    turn,
    round,
  }
}

describe('matchesTrigger', () => {
  describe('event type matching', () => {
    it('matches when event type equals trigger.on', () => {
      const trigger: EventTrigger = { on: 'card-play', target: 'self' }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(true)
    })

    it('does not match when event type differs from trigger.on', () => {
      const trigger: EventTrigger = { on: 'card-draw', target: 'self' }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(false)
    })
  })

  describe('target matching - self', () => {
    it('matches when target is self and event instanceId matches source card', () => {
      const trigger: EventTrigger = { on: 'card-play', target: 'self' }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(true)
    })

    it('does not match when target is self but event instanceId differs', () => {
      const trigger: EventTrigger = { on: 'card-play', target: 'self' }
      const event = createCardPlayEvent('card-2')
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(event, CARD, 'hand', trigger, run)).toBe(false)
    })
  })

  describe('target matching - other', () => {
    it('matches when target is other and event instanceId differs from source card', () => {
      const trigger: EventTrigger = { on: 'card-play', target: 'other' }
      const event = createCardPlayEvent('card-2')
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(event, CARD, 'hand', trigger, run)).toBe(true)
    })

    it('does not match when target is other but event instanceId matches source card', () => {
      const trigger: EventTrigger = { on: 'card-play', target: 'other' }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(false)
    })
  })

  describe('target matching - any', () => {
    it('matches when target is any regardless of instanceId', () => {
      const trigger: EventTrigger = { on: 'card-play', target: 'any' }
      const event = createCardPlayEvent('card-2')
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(event, CARD, 'hand', trigger, run)).toBe(true)
    })

    it('matches when target is any even for same card', () => {
      const trigger: EventTrigger = { on: 'card-play', target: 'any' }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(true)
    })
  })

  describe('target matching - CardMatcher', () => {
    it('matches when CardMatcher criteria are satisfied', () => {
      const sourceCard = createCard({ instanceId: 'source-card' })
      const targetCard = createCard({ instanceId: 'target-card', id: 'score', cost: 0 })
      const trigger: EventTrigger = { on: 'card-play', target: { cardId: 'score' } }
      const event = createCardPlayEvent('target-card', 'score')
      const run = createTestRun({
        cards: { ...EMPTY_PILES, hand: [sourceCard, targetCard] },
      })

      expect(matchesTrigger(event, sourceCard, 'hand', trigger, run)).toBe(true)
    })

    it('does not match when CardMatcher criteria are not satisfied', () => {
      const sourceCard = createCard({ instanceId: 'source-card' })
      const targetCard = createCard({ instanceId: 'target-card', id: 'debt' })
      const trigger: EventTrigger = { on: 'card-play', target: { cardId: 'score' } }
      const event = createCardPlayEvent('target-card', 'debt')
      const run = createTestRun({
        cards: { ...EMPTY_PILES, hand: [sourceCard, targetCard] },
      })

      expect(matchesTrigger(event, sourceCard, 'hand', trigger, run)).toBe(false)
    })

    it('does not match when target card cannot be found', () => {
      const sourceCard = createCard({ instanceId: 'source-card' })
      const trigger: EventTrigger = { on: 'card-play', target: { cardId: 'score' } }
      const event = createCardPlayEvent('nonexistent-card', 'score')
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [sourceCard] } })

      expect(matchesTrigger(event, sourceCard, 'hand', trigger, run)).toBe(false)
    })
  })

  describe('location requirements', () => {
    it('matches when card is in required location', () => {
      const trigger: EventTrigger = { on: 'turn-start', locations: ['board'] }
      const run = createTestRun({ cards: { ...EMPTY_PILES, board: [CARD] } })

      expect(matchesTrigger(TURN_START_EVENT, CARD, 'board', trigger, run)).toBe(true)
    })

    it('does not match when card is not in required location', () => {
      const trigger: EventTrigger = { on: 'turn-start', locations: ['board'] }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(TURN_START_EVENT, CARD, 'hand', trigger, run)).toBe(false)
    })

    it('matches when card is in one of multiple required locations', () => {
      const trigger: EventTrigger = {
        on: 'card-play',
        target: 'self',
        locations: ['hand', 'board'],
      }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(true)
    })

    it('does not match when card location cannot be found', () => {
      const trigger: EventTrigger = { on: 'turn-start', locations: ['board'] }
      const run = createTestRun({ cards: EMPTY_PILES })

      expect(matchesTrigger(TURN_START_EVENT, CARD, 'hand', trigger, run)).toBe(false)
    })
  })

  describe('custom when conditions', () => {
    it('matches when when() returns true', () => {
      const trigger: EventTrigger = {
        on: 'card-play',
        target: 'self',
        when: (ctx) => ctx.run.resources.points === 0,
      }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, hand: [CARD] },
        resources: { points: 0 },
      })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(true)
    })

    it('does not match when when() returns false', () => {
      const trigger: EventTrigger = {
        on: 'card-play',
        target: 'self',
        when: (ctx) => ctx.run.resources.points === 0,
      }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, hand: [CARD] },
        resources: { points: 5 },
      })

      expect(matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)).toBe(false)
    })

    it('passes correct context to when()', () => {
      let capturedContext: unknown = null
      const trigger: EventTrigger = {
        on: 'card-play',
        target: 'self',
        when: (ctx) => {
          capturedContext = ctx
          return true
        },
      }
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      matchesTrigger(PLAY_EVENT, CARD, 'hand', trigger, run)

      expect(capturedContext).toMatchObject({
        event: PLAY_EVENT,
        sourceCard: CARD,
        run,
      })
    })
  })

  describe('no target specified', () => {
    it('matches lifecycle events without target', () => {
      const trigger: EventTrigger = { on: 'turn-start' }
      const run = createTestRun({ cards: { ...EMPTY_PILES, board: [CARD] } })

      expect(matchesTrigger(TURN_START_EVENT, CARD, 'board', trigger, run)).toBe(true)
    })
  })

  describe('card-draw events', () => {
    it('matches card-draw event with self target', () => {
      const trigger: EventTrigger = { on: 'card-draw', target: 'self' }
      const event = createCardDrawEvent('card-1')
      const run = createTestRun({ cards: { ...EMPTY_PILES, hand: [CARD] } })

      expect(matchesTrigger(event, CARD, 'hand', trigger, run)).toBe(true)
    })

    it('matches card-draw event watching other cards', () => {
      const watcherCard = createCard({ instanceId: 'watcher' })
      const drawnCard = createCard({ instanceId: 'drawn-card' })
      const trigger: EventTrigger = { on: 'card-draw', target: 'other' }
      const event = createCardDrawEvent('drawn-card')
      const run = createTestRun({
        cards: { ...EMPTY_PILES, hand: [watcherCard, drawnCard] },
      })

      expect(matchesTrigger(event, watcherCard, 'hand', trigger, run)).toBe(true)
    })
  })
})

describe('canActivate', () => {
  describe('resource costs', () => {
    it('returns true when player has enough resources', () => {
      const trigger: EventTrigger = {
        on: 'card-activate',
        target: 'self',
        costs: { [Resource.POINTS]: 5 },
      }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        resources: { points: 10 },
      })

      expect(canActivate(trigger, CARD, run)).toBe(true)
    })

    it('returns true when player has exact resources', () => {
      const trigger: EventTrigger = {
        on: 'card-activate',
        target: 'self',
        costs: { [Resource.POINTS]: 5 },
      }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        resources: { points: 5 },
      })

      expect(canActivate(trigger, CARD, run)).toBe(true)
    })

    it('returns false when player lacks resources', () => {
      const trigger: EventTrigger = {
        on: 'card-activate',
        target: 'self',
        costs: { [Resource.POINTS]: 5 },
      }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        resources: { points: 3 },
      })

      expect(canActivate(trigger, CARD, run)).toBe(false)
    })

    it('returns true when no costs specified', () => {
      const trigger: EventTrigger = { on: 'card-activate', target: 'self' }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        resources: { points: 0 },
      })

      expect(canActivate(trigger, CARD, run)).toBe(true)
    })
  })

  describe('usage limits - perTurn', () => {
    it('returns true when under perTurn limit', () => {
      const trigger: EventTrigger = { on: 'card-activate', target: 'self', limit: { perTurn: 2 } }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        stats: { turns: 1, rounds: 1 },
        events: [ACTIVATE_EVENT],
      })

      expect(canActivate(trigger, CARD, run)).toBe(true)
    })

    it('returns false when at perTurn limit', () => {
      const trigger: EventTrigger = { on: 'card-activate', target: 'self', limit: { perTurn: 1 } }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        stats: { turns: 1, rounds: 1 },
        events: [ACTIVATE_EVENT],
      })

      expect(canActivate(trigger, CARD, run)).toBe(false)
    })

    it('resets count on new turn', () => {
      const trigger: EventTrigger = { on: 'card-activate', target: 'self', limit: { perTurn: 1 } }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        stats: { turns: 2, rounds: 1 },
        events: [ACTIVATE_EVENT], // Previous turn
      })

      expect(canActivate(trigger, CARD, run)).toBe(true)
    })
  })

  describe('usage limits - perRound', () => {
    it('returns false when at perRound limit', () => {
      const trigger: EventTrigger = { on: 'card-activate', target: 'self', limit: { perRound: 1 } }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        stats: { turns: 2, rounds: 1 },
        events: [ACTIVATE_EVENT],
      })

      expect(canActivate(trigger, CARD, run)).toBe(false)
    })

    it('resets count on new round', () => {
      const trigger: EventTrigger = { on: 'card-activate', target: 'self', limit: { perRound: 1 } }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        stats: { turns: 1, rounds: 2 },
        events: [ACTIVATE_EVENT], // Previous round
      })

      expect(canActivate(trigger, CARD, run)).toBe(true)
    })
  })

  describe('usage limits - perRun', () => {
    it('returns false when at perRun limit', () => {
      const trigger: EventTrigger = { on: 'card-activate', target: 'self', limit: { perRun: 2 } }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        stats: { turns: 5, rounds: 3 },
        events: [ACTIVATE_EVENT, createCardActivateEvent('card-1', 0, 'test-card', 3, 2)],
      })

      expect(canActivate(trigger, CARD, run)).toBe(false)
    })
  })

  describe('combined costs and limits', () => {
    it('returns false when resources ok but limit reached', () => {
      const trigger: EventTrigger = {
        on: 'card-activate',
        target: 'self',
        costs: { [Resource.POINTS]: 5 },
        limit: { perTurn: 1 },
      }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        resources: { points: 100 },
        stats: { turns: 1, rounds: 1 },
        events: [ACTIVATE_EVENT],
      })

      expect(canActivate(trigger, CARD, run)).toBe(false)
    })

    it('returns false when limit ok but resources insufficient', () => {
      const trigger: EventTrigger = {
        on: 'card-activate',
        target: 'self',
        costs: { [Resource.POINTS]: 5 },
        limit: { perTurn: 3 },
      }
      const run = createTestRun({
        cards: { ...EMPTY_PILES, board: [CARD] },
        resources: { points: 2 },
        stats: { turns: 1, rounds: 1 },
        events: [],
      })

      expect(canActivate(trigger, CARD, run)).toBe(false)
    })
  })
})

describe('findMatchingAbilities', () => {
  it('finds abilities matching a card-play event', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [ADD_POINT_COMMAND],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })
    const event = createCardPlayEvent('card-1')
    const run = createTestRun({
      cards: { ...EMPTY_PILES, hand: [card] },
    })

    const matches = findMatchingAbilities(run, event)

    expect(matches).toHaveLength(1)
    expect(matches[0].card).toBe(card)
    expect(matches[0].ability).toBe(ability)
  })

  it('finds multiple abilities on the same card', () => {
    const ability1: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [ADD_POINT_COMMAND],
    }
    const ability2: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [{ type: 'update-resource', params: { resource: Resource.POINTS, delta: 2 } }],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability1, ability2] })
    const event = createCardPlayEvent('card-1')
    const run = createTestRun({
      cards: { ...EMPTY_PILES, hand: [card] },
    })

    const matches = findMatchingAbilities(run, event)

    expect(matches).toHaveLength(2)
  })

  it('finds abilities from multiple cards', () => {
    const ability1: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'any' },
      commands: [ADD_POINT_COMMAND],
    }
    const ability2: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'any' },
      commands: [{ type: 'update-resource', params: { resource: Resource.POINTS, delta: 2 } }],
    }
    const card1 = createCard({ instanceId: 'card-1', abilities: [ability1] })
    const card2 = createCard({ instanceId: 'card-2', abilities: [ability2] })
    const event = createCardPlayEvent('card-3')
    const run = createTestRun({
      cards: { ...EMPTY_PILES, hand: [card1, card2] },
    })

    const matches = findMatchingAbilities(run, event)

    expect(matches).toHaveLength(2)
  })

  it('checks all locations for lifecycle events', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'turn-start' },
      commands: [ADD_POINT_COMMAND],
    }
    const handCard = createCard({ instanceId: 'hand-card', abilities: [ability] })
    const boardCard = createCard({ instanceId: 'board-card', abilities: [ability] })
    const run = createTestRun({
      cards: { ...EMPTY_PILES, hand: [handCard], board: [boardCard] },
    })

    const matches = findMatchingAbilities(run, TURN_START_EVENT)

    // Board card, hand card, rules card
    expect(matches).toHaveLength(3)
  })

  it('respects trigger.locations for lifecycle events', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'turn-start', locations: ['board'] }, // Only triggers when on board
      commands: [ADD_POINT_COMMAND],
    }
    const handCard = createCard({ instanceId: 'hand-card', abilities: [ability] })
    const run = createTestRun({
      cards: { ...EMPTY_PILES, hand: [handCard] },
    })

    const matches = findMatchingAbilities(run, TURN_START_EVENT)

    // Only match rules card. Card in hand only has a board-specific trigger
    expect(matches).toHaveLength(1)
  })

  it('checks hand and board cards for card events', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'any' },
      commands: [ADD_POINT_COMMAND],
    }
    const handCard = createCard({ instanceId: 'hand-card', abilities: [ability] })
    const boardCard = createCard({ instanceId: 'board-card', abilities: [ability] })
    const event = createCardPlayEvent('some-other-card')
    const run = createTestRun({
      cards: { ...EMPTY_PILES, hand: [handCard], board: [boardCard] },
    })

    const matches = findMatchingAbilities(run, event)

    expect(matches).toHaveLength(2)
  })

  it('returns empty array when no abilities match', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-draw', target: 'self' },
      commands: [ADD_POINT_COMMAND],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })
    const event = createCardPlayEvent('card-1')
    const run = createTestRun({
      cards: { ...EMPTY_PILES, hand: [card] },
    })

    const matches = findMatchingAbilities(run, event)

    expect(matches).toHaveLength(0)
  })
})

describe('handleCommand ability cascade', () => {
  const PLAY_CARD_1: import('../../utils/commands').PlayCardCommand = {
    type: 'play-card',
    params: { instanceId: 'card-1' },
  }

  it('throws when no run exists', () => {
    const gameState = createTestGameState()
    gameState.game.run = null

    expect(() => handleCommand(gameState, PLAY_CARD_1, { kind: 'player' })).toThrow(
      'Cannot handle command with no run',
    )
  })

  it('applies update-resource commands from card-play abilities', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [{ type: 'update-resource', params: { resource: Resource.POINTS, delta: 5 } }],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })
    const gameState = createTestGameState({
      cards: { ...EMPTY_PILES, hand: [card] },
      resources: { points: 10 },
    })

    const result = handleCommand(gameState, PLAY_CARD_1, { kind: 'player' })

    expect(result.game.run!.resources.points).toBe(15)
  })

  it('applies multiple commands in order', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [
        { type: 'update-resource', params: { resource: Resource.POINTS, delta: 5 } },
        { type: 'update-resource', params: { resource: Resource.POINTS, delta: 3 } },
      ],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })
    const gameState = createTestGameState({
      cards: { ...EMPTY_PILES, hand: [card] },
      resources: { points: 0 },
    })

    const result = handleCommand(gameState, PLAY_CARD_1, { kind: 'player' })

    expect(result.game.run!.resources.points).toBe(8)
  })

  it('processes abilities from multiple cards', () => {
    const ability1: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'any' },
      commands: [ADD_POINT_COMMAND],
    }
    const ability2: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'any' },
      commands: [{ type: 'update-resource', params: { resource: Resource.POINTS, delta: 2 } }],
    }
    const card1 = createCard({ instanceId: 'card-1', abilities: [ability1] })
    const card2 = createCard({ instanceId: 'card-2', abilities: [ability2] })
    const gameState = createTestGameState({
      cards: { ...EMPTY_PILES, hand: [card1, card2] },
      resources: { points: 0 },
    })

    const result = handleCommand(gameState, PLAY_CARD_1, { kind: 'player' })

    expect(result.game.run!.resources.points).toBe(3)
  })

  it('opens card choice modal and stores pending choice', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [
        {
          type: 'card-choice',
          params: {
            options: 3,
            tags: ['basic'],
            choiceHandler: (cardId) => [
              { type: 'collect-card', params: { cards: { [cardId]: 1 } } },
            ],
          },
        },
      ],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })
    const gameState = createTestGameState({
      cards: { ...EMPTY_PILES, hand: [card] },
    })

    const result = handleCommand(gameState, PLAY_CARD_1, { kind: 'player' })

    expect(result.viewData.modalView).toBe('card-choice')
    expect(result.viewData.pendingChoice).not.toBeNull()
  })

  it('resolves self references in remove-card commands', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [{ type: 'remove-card', params: { instanceId: 'self' } }],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })
    const gameState = createTestGameState({
      cards: { ...EMPTY_PILES, hand: [card] },
    })

    const result = handleCommand(gameState, PLAY_CARD_1, { kind: 'player' })

    expect(result.game.run!.cards.hand).toHaveLength(0)
    expect(result.game.run!.cards.discardPile).toHaveLength(0)
  })

  it("resolves 'target' to the triggering event's card, not the ability source", () => {
    // Watcher on board removes any other played card. If 'target' didn't resolve,
    // remove-card would receive the literal string 'target' and throw.
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'other' },
      commands: [{ type: 'remove-card', params: { instanceId: 'target' } }],
    }
    const watcher = createCard({ instanceId: 'watcher', abilities: [ability] })
    const played = createCard({ instanceId: 'played', abilities: [] })
    const gameState = createTestGameState({
      cards: { ...EMPTY_PILES, hand: [played], board: [watcher] },
    })

    const result = handleCommand(
      gameState,
      { type: 'play-card', params: { instanceId: 'played' } },
      { kind: 'player' },
    )

    expect(result.game.run!.cards.board.map((c) => c.instanceId)).toEqual(['watcher'])
    expect(result.game.run!.cards.hand).toHaveLength(0)
    expect(result.game.run!.cards.discardPile).toHaveLength(0)
  })
})

describe('isAsset', () => {
  it('returns true when card has ability with board location', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'turn-start', locations: ['board'] },
      commands: [ADD_POINT_COMMAND],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })

    expect(isAsset(card)).toBe(true)
  })

  it('returns true when any ability has board location', () => {
    const ability1: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [ADD_POINT_COMMAND],
    }
    const ability2: Ability = {
      type: 'reactive',
      trigger: { on: 'turn-start', locations: ['board'] },
      commands: [{ type: 'update-resource', params: { resource: Resource.POINTS, delta: 2 } }],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability1, ability2] })

    expect(isAsset(card)).toBe(true)
  })

  it('returns false when no ability has board location', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'self' },
      commands: [ADD_POINT_COMMAND],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })

    expect(isAsset(card)).toBe(false)
  })

  it('returns false when card has no abilities', () => {
    const card = createCard({ instanceId: 'card-1', abilities: [] })

    expect(isAsset(card)).toBe(false)
  })

  it('returns true when location includes board among others', () => {
    const ability: Ability = {
      type: 'reactive',
      trigger: { on: 'card-play', target: 'any', locations: ['hand', 'board'] },
      commands: [ADD_POINT_COMMAND],
    }
    const card = createCard({ instanceId: 'card-1', abilities: [ability] })

    expect(isAsset(card)).toBe(true)
  })
})

describe('isEntity', () => {
  it('returns true when card has only attack', () => {
    const card = createCard({ instanceId: 'card-1', abilities: [], attack: 1 })
    expect(isEntity(card)).toBe(true)
  })

  it('returns true when card has only defense', () => {
    const card = createCard({ instanceId: 'card-1', abilities: [], defense: 1 })
    expect(isEntity(card)).toBe(true)
  })

  it('returns true when a stat is zero', () => {
    const card = createCard({ instanceId: 'card-1', abilities: [], attack: 0 })
    expect(isEntity(card)).toBe(true)
  })

  it('returns false when card has neither attack nor defense', () => {
    const card = createCard({ instanceId: 'card-1', abilities: [] })
    expect(isEntity(card)).toBe(false)
  })
})

describe('double choice card', () => {
  function playDoubleChoice() {
    const cardInstance = { ...doubleChoice, instanceId: 'test-instance-1' }
    const gameState = createTestGameState({
      cards: { ...EMPTY_PILES, hand: [cardInstance] },
    })
    return handleCommand(
      gameState,
      { type: 'play-card', params: { instanceId: 'test-instance-1' } },
      { kind: 'player' },
    )
  }

  it('opens the first modal when a card with two choices is played', () => {
    const result = playDoubleChoice()

    expect(result.viewData.modalView).toBe('card-choice')
    expect(result.viewData.pendingChoice).not.toBeNull()
    expect(result.viewData.cardOptions.length).toBeGreaterThan(0)
  })

  it('opens the second modal after the first choice is made', () => {
    const afterFirstModal = playDoubleChoice()
    const firstChoice = afterFirstModal.viewData.cardOptions[0]

    const afterFirstChoice = resolveChoice(afterFirstModal, firstChoice)

    expect(afterFirstChoice.viewData.modalView).toBe('card-choice')
    expect(afterFirstChoice.viewData.pendingChoice).not.toBeNull()
    expect(afterFirstChoice.viewData.cardOptions.length).toBeGreaterThan(0)
  })

  it('completes after the second choice is made', () => {
    // Note: choices will be non-deterministic until randomization
    // is properly modularized
    const afterFirstModal = playDoubleChoice()
    const firstChoice = afterFirstModal.viewData.cardOptions[0]
    const afterFirstChoice = resolveChoice(afterFirstModal, firstChoice)
    const secondChoice = afterFirstChoice.viewData.cardOptions[0]
    const afterSecondChoice = resolveChoice(afterFirstChoice, secondChoice)

    expect(afterSecondChoice.viewData.modalView).toBeNull()
    expect(afterSecondChoice.viewData.pendingChoice).toBeNull()
    expect(afterSecondChoice.game.collection.cards).toEqual(
      firstChoice === secondChoice
        ? { [firstChoice]: 2 } // both choices can be the same
        : { [firstChoice]: 1, [secondChoice]: 1 }, // but are usually different
    )
  })
})
