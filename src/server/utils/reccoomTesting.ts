import type { ReccoomEvent } from '~~/shared/utils/reccoom'
import {
  TESTING_EVENT_NAME,
  TESTING_EVENT_RECOMMENDATION_ROW_IDS,
  TESTING_EVENT_ROW_ID,
} from '~~/shared/utils/testing'

// mirrors the events that `testingGraphql.ts` serves, so reccoom-backed
// fields agree with the event pages' GraphQL data
const TESTING_RECCOOM_EVENTS: ReccoomEvent[] = [
  {
    dates: [
      '2030-06-15T18:00:00+00:00',
      '2030-07-13T18:00:00+00:00',
      '2030-08-10T18:00:00+00:00',
    ],
    description: '<p>Meet the community behind vibetype.</p>',
    end: '2030-06-15T21:00:00+00:00',
    event_id: TESTING_EVENT_ROW_ID,
    event_ids: [TESTING_EVENT_ROW_ID],
    name: TESTING_EVENT_NAME,
    start: '2030-06-15T18:00:00+00:00',
    urls: [
      'https://example.com/community-meetup',
      'https://tickets.example.com/community-meetup',
    ],
  },
  {
    dates: ['2030-07-20T19:00:00+00:00', '2030-08-17T19:00:00+00:00'],
    description: '<p>Dance above the city.</p>',
    end: '2030-07-20T23:00:00+00:00',
    event_id: TESTING_EVENT_RECOMMENDATION_ROW_IDS[0],
    event_ids: [TESTING_EVENT_RECOMMENDATION_ROW_IDS[0]],
    name: 'Summer Rooftop Party',
    start: '2030-07-20T19:00:00+00:00',
    urls: [
      'https://example.com/summer-rooftop-party',
      'https://tickets.example.com/summer-rooftop-party',
    ],
  },
  {
    dates: ['2030-08-10T17:30:00+00:00'],
    description: '<p>Bring your favourite game.</p>',
    end: '2030-08-10T21:30:00+00:00',
    event_id: TESTING_EVENT_RECOMMENDATION_ROW_IDS[1],
    event_ids: [TESTING_EVENT_RECOMMENDATION_ROW_IDS[1]],
    name: 'Board Game Night',
    start: '2030-08-10T17:30:00+00:00',
    urls: ['https://example.com/board-game-night'],
  },
]

export const getTestingReccoomEvent = (eventId: string) =>
  TESTING_RECCOOM_EVENTS.find(
    (event) => event.event_id === eventId || event.event_ids.includes(eventId),
  )
