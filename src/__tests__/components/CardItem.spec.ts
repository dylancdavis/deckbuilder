import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CardItem from '../../components/CardItem.vue'
import { basicEntity, score, type IllustrationBackground } from '../../utils/cards'

const mountIllustration = (background: IllustrationBackground) =>
  mount(CardItem, {
    props: { card: { ...score, art: { kind: 'illustration', image: 'squirrel', background } } },
  })

describe('CardItem', () => {
  it('does not render attack/defense when undefined', () => {
    const { attack: _a, defense: _d, ...cardWithoutStats } = score
    const wrapper = mount(CardItem, { props: { card: cardWithoutStats } })
    expect(wrapper.find('.card-attack').exists()).toBe(false)
    expect(wrapper.find('.card-defense').exists()).toBe(false)
  })

  it('renders attack when defined', () => {
    const wrapper = mount(CardItem, {
      props: { card: { ...score, attack: 3 } },
    })
    expect(wrapper.find('.card-attack').text()).toBe('3')
  })

  it('renders defense when defined', () => {
    const wrapper = mount(CardItem, {
      props: { card: { ...score, defense: 5 } },
    })
    expect(wrapper.find('.card-defense').text()).toBe('5')
  })

  it('renders zero values (not hidden by falsiness)', () => {
    const wrapper = mount(CardItem, {
      props: { card: { ...score, attack: 0, defense: 0 } },
    })
    expect(wrapper.find('.card-attack').text()).toBe('0')
    expect(wrapper.find('.card-defense').text()).toBe('0')
  })

  it('marks entities, and only entities, for the bottom ribbon', () => {
    const entity = mount(CardItem, { props: { card: basicEntity } })
    const action = mount(CardItem, { props: { card: score } })
    expect(entity.classes()).toContain('card-entity')
    expect(action.classes()).not.toContain('card-entity')
  })

  it('renders an icon as an svg', () => {
    const wrapper = mount(CardItem, { props: { card: score } })
    expect(wrapper.find('.card-image svg').exists()).toBe(true)
    expect(wrapper.find('.card-image img').exists()).toBe(false)
  })

  it('renders an illustration over its photo, blurred as the card asks', () => {
    const wrapper = mountIllustration({ type: 'photo', blur: 3 })
    expect(wrapper.find('img.card-illustration').attributes('src')).toContain('squirrel.webp')
    expect(wrapper.find('.card-photo img').attributes('src')).toContain('squirrel-photo.webp')
    expect(wrapper.find('.card-photo').attributes('style')).toContain('--card-photo-blur: 3')
    expect(wrapper.find('.card-image svg').exists()).toBe(false)
  })

  it('leaves the photo sharp by default', () => {
    const wrapper = mountIllustration({ type: 'photo' })
    expect(wrapper.find('.card-photo').attributes('style')).toContain('--card-photo-blur: 0')
  })

  it('renders an illustration on a gradient without its photo', () => {
    const wrapper = mountIllustration({ type: 'gradient', gradient: ['#111111', '#222222'] })
    expect(wrapper.find('img.card-illustration').exists()).toBe(true)
    expect(wrapper.find('.card-photo').exists()).toBe(false)
    expect(wrapper.attributes('style')).toContain('--card-gradient-start: #111111')
  })
})
