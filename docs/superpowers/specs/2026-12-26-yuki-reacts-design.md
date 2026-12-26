# Yuki reacts in the chat: design

**Status:** approved, from a working preview.

**Why:** Yuki is the helper people talk to, but in the chat Yuki only showed how the budget was doing, and was gone while typing.

## Approaches considered

- **React in the strip above the messages (chosen):** Yuki is already there, so nothing covers the conversation.
- Yuki beside each reply: many cats at once, and less room for words on a small phone.
- Yuki floating over the messages: easiest to notice, but it covers what was said.

## What the user sees

| When                                                             | Yuki                                                       |
| ---------------------------------------------------------------- | ---------------------------------------------------------- |
| The chat is opened                                               | waves and says hi                                          |
| The microphone is on                                             | leans in with ears up and sound waves (new pose, `listen`) |
| Something is being typed                                         | the same pose without the waves, looking down at the words |
| Any reply arrives                                                | the mouth moves for a moment                               |
| Spending is logged                                               | happy                                                      |
| A price fits today                                               | love                                                       |
| A price fits, but over today's limit                             | alert                                                      |
| Yuki did not understand or hear                                  | think                                                      |
| Over the budget, a price that does not fit, or nothing was saved | worried                                                    |

- Yuki is 104px wide instead of 56px, and 64px with the keyboard open instead of hidden (36px on very short screens, so the
  messages keep their room).
- In the dark theme the marks beside Yuki (question mark, waves) are light.

## Rules

- Replies are never delayed for the animation. A reaction is about 3.5 seconds, then Yuki goes back to how the budget is.
- The microphone comes first, then a reaction, then typing. Typing ends a reaction.
- Coming back from a form to the chat does not wave again, and old messages are not reacted to again.
- With reduced motion only the pose changes.

## Tasks

1. `catArt.ts`: the `listen` pose, `yk-mouth` around each mouth, and the talking mouth `yk-say`. Test: every mood in `catArt.test.ts`.
2. `Mascot.tsx` and `index.css`: `talking` and `typing`, and the motion.
3. `useReaction.ts` and `ChatSheet.tsx`: the table above. `App.tsx` says when the chat is freshly opened.
4. Browser checks: `chat` for each row, `chatKeyboard` for Yuki staying in view with room for the messages.
