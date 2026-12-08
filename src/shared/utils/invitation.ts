// mirrors the check on the event's invitation text in sqitch, which rejects
// any other placeholder
export const INVITATION_TEXT_PLACEHOLDERS = [
  'event',
  'link',
  'name',
  'organizer',
  'start',
] as const

export type InvitationTextPlaceholder =
  (typeof INVITATION_TEXT_PLACEHOLDERS)[number]

const PLACEHOLDER_ALTERNATION = INVITATION_TEXT_PLACEHOLDERS.join('|')

export const REGEX_INVITATION_TEXT_BRACE_INVALID = new RegExp(
  `\\{(?!(?:${PLACEHOLDER_ALTERNATION})\\})`,
)

const REGEX_INVITATION_TEXT_PLACEHOLDER = new RegExp(
  `\\{(${PLACEHOLDER_ALTERNATION})\\}`,
  'g',
)

export const getInvitationTextPlaceholder = (
  placeholder: InvitationTextPlaceholder,
) => `{${placeholder}}`

export const hasInvitationTextLink = (template: string) =>
  template.includes(getInvitationTextPlaceholder('link'))

// a single pass, so that a value containing a placeholder, like a guest named
// "{link}", stays as it is
export const getInvitationText = ({
  template,
  values,
}: {
  template: string
  values: Record<InvitationTextPlaceholder, string>
}) =>
  template.replace(
    REGEX_INVITATION_TEXT_PLACEHOLDER,
    (_match, placeholder: InvitationTextPlaceholder) => values[placeholder],
  )
