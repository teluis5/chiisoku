import { makeTrends } from '../data/life-trends';
export const GET = () => Response.json(makeTrends());
