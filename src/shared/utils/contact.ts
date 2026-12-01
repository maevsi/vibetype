import { graphql, useFragment } from '~~/gql/generated'
import type { FragmentType } from '~~/gql/generated'
import type { ContactItemFragment } from '~~/gql/generated/graphql'
import type { MakeOptional } from '~~/shared/types/utility'
import { getContactName } from '~~/shared/utils/model'
import { getPhoneNumberFormatted } from '~~/shared/utils/phoneNumber'

// Shared field-shape contract for `Contact` data drilled through many
// components (see `Pick<ContactItemFragment, ...>` usages) and used
// server-side for ical generation.
export const ContactItem = graphql(`
  fragment ContactItem on Contact {
    accountId
    accountByAccountId {
      id
      rowId
      username
    }
    accountByCreatedBy {
      id
      rowId
      username
    }
    createdBy
    emailAddresses
    emailAddressHash
    firstName
    id
    language
    lastName
    nickname
    note
    phoneNumber
    rowId
    url
  }
`)

export const getContactItem = (
  fragment?: FragmentType<typeof ContactItem> | null,
) => useFragment(ContactItem, fragment)

type ContactNamed = MakeOptional<
  Pick<
    ContactItemFragment,
    | 'accountByAccountId'
    | 'emailAddresses'
    | 'firstName'
    | 'lastName'
    | 'nickname'
    | 'phoneNumber'
  >,
  'emailAddresses' | 'nickname' | 'phoneNumber'
>

// The name a contact shows and sorts by; one without a name shows its primary email address, else its phone number, which also keeps it in a stable place instead of bunching such contacts at the front.
export const getContactSortKey = (contact: ContactNamed) =>
  getContactName({ account: contact.accountByAccountId, contact }) ||
  contact.emailAddresses?.[0] ||
  getPhoneNumberFormatted(contact.phoneNumber) ||
  ''

// The server orders contacts by their primary key, the only ordering whose cursors survive contacts without a name, so the order people see is established here.
export const getContactsSorted = <Contact extends ContactNamed>(
  contacts: Contact[],
) =>
  [...contacts].sort((a, b) =>
    getContactSortKey(a).localeCompare(getContactSortKey(b)),
  )

export const normalizeSearchText = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

// Covers every property a row shows plus the nickname, which the sort key prefers but the row hides.
export const getContactSearchText = (
  contact: ContactNamed & Partial<Pick<ContactItemFragment, 'phoneNumber'>>,
) =>
  [
    contact.nickname,
    contact.firstName,
    contact.lastName,
    contact.accountByAccountId?.username,
    ...(contact.emailAddresses ?? []),
    contact.phoneNumber,
  ]
    .map((property) => normalizeSearchText(property ?? ''))
    .filter(Boolean)
    .join(' ')

// Every word has to match, so that adding a last name narrows the results instead of widening them.
export const isSearchTextMatch = (searchText: string, query: string) =>
  normalizeSearchText(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((part) => searchText.includes(part))

export type ContactCreationCandidate = {
  accountId?: string
  emailAddress?: string
  username?: string
}

// Someone who is searched for but is not in the contact book yet can be turned
// into a contact right away, either through the account behind the searched
// username or through the searched email address.
export const getContactCreationCandidate = ({
  accountId,
  contacts,
  emailAddress,
  username,
}: {
  accountId?: string
  contacts: Pick<ContactItemFragment, 'accountByAccountId' | 'emailAddresses'>[]
  emailAddress?: string
  username?: string
}): ContactCreationCandidate | undefined => {
  if (emailAddress) {
    return contacts.some((contact) =>
      contact.emailAddresses?.some(
        (contactEmailAddress) =>
          contactEmailAddress.toLowerCase() === emailAddress.toLowerCase(),
      ),
    )
      ? undefined
      : { emailAddress }
  }

  if (!accountId || !username) return undefined

  return contacts.some(
    (contact) =>
      contact.accountByAccountId?.username.toLowerCase() ===
      username.toLowerCase(),
  )
    ? undefined
    : { accountId, username }
}
