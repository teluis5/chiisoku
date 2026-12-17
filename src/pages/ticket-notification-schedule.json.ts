import type { APIRoute } from 'astro';
import { japanDate } from '../data/event-title';
import { getTicketNotificationSchedule } from '../data/ticket-notification-schedule';

export const GET: APIRoute = () => Response.json(getTicketNotificationSchedule(japanDate()));
