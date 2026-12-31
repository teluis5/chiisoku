import { makeCatalogue } from '../data/life-catalog';

export async function GET() {
  return Response.json(await makeCatalogue());
}
