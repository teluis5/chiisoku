import { makeActivity } from '../data/life-activity';
export const GET = () => Response.json(makeActivity());
