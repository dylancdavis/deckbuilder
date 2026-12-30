import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed } from 'vue'
import CardItem from '@/components/CardItem.vue'
import { cards, type Card, type IllustrationBackground, type IllustrationId } from '@/utils/cards'

const meta: Meta<typeof CardItem> = {
  title: 'Components/CardItem',
  component: CardItem,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    card: cards.score,
  },
}

interface IllustrationArgs {
  image: IllustrationId
  background: IllustrationBackground['type']
  blur: number
  gradientStart: string
  gradientEnd: string
}

/** The controls set the same fields as a card's `art` data */
const illustrationStory = (args: Partial<IllustrationArgs>): StoryObj<IllustrationArgs> => ({
  args: {
    image: 'squirrel',
    background: 'photo',
    blur: 0,
    gradientStart: '#6fa3dc',
    gradientEnd: '#1f4a86',
    ...args,
  },
  argTypes: {
    image: { control: { type: 'inline-radio' }, options: ['squirrel', 'parakeet'] },
    background: { control: { type: 'inline-radio' }, options: ['photo', 'gradient'] },
    blur: {
      control: { type: 'range', min: 0, max: 10, step: 0.25 },
      if: { arg: 'background', eq: 'photo' },
    },
    gradientStart: { control: 'color', if: { arg: 'background', eq: 'gradient' } },
    gradientEnd: { control: 'color', if: { arg: 'background', eq: 'gradient' } },
  },
  render: (args) => ({
    components: { CardItem },
    setup: () => ({
      card: computed<Card>(() => ({
        ...cards[args.image],
        art: {
          kind: 'illustration',
          image: args.image,
          background:
            args.background === 'photo'
              ? { type: 'photo', blur: args.blur }
              : { type: 'gradient', gradient: [args.gradientStart, args.gradientEnd] },
        },
      })),
    }),
    template: '<CardItem :card="card" />',
  }),
})

export const Squirrel = illustrationStory({ image: 'squirrel', blur: 1 })

export const Parakeet = illustrationStory({ image: 'parakeet' })

export const WithoutPhoto = illustrationStory({ background: 'gradient' })
