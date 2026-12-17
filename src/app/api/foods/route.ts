import { NextResponse } from 'next/server';
import {
  createCustomFood,
  createOrUpdateRecipe,
  findFoodByBarcode,
  getFrequentFoods,
  searchFoods,
} from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const barcode = searchParams.get('barcode');
    if (barcode) {
      const food = findFoodByBarcode(barcode);
      return NextResponse.json({ food, foods: food ? [food] : [] });
    }

    const frequent = searchParams.get('frequent') === '1';
    if (frequent) {
      const profileId = searchParams.get('profileId') || undefined;
      const limit = Number(searchParams.get('limit')) || 30;
      const mealType = searchParams.get('mealType');
      const foods = getFrequentFoods(
        profileId,
        limit,
        mealType === 'breakfast' || mealType === 'lunch' || mealType === 'dinner' || mealType === 'snack'
          ? mealType
          : undefined
      );
      return NextResponse.json({ foods });
    }

    const foods = searchFoods({
      q: searchParams.get('q') || undefined,
      category: searchParams.get('category') || undefined,
      source: searchParams.get('source') || undefined,
      includeArchived: searchParams.get('includeArchived') === '1',
      limit: Number(searchParams.get('limit')) || 150,
    });
    return NextResponse.json({ foods });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    if (body?.source === 'recipe' || Array.isArray(body?.items)) {
      const recipe = createOrUpdateRecipe({
        id: typeof body?.id === 'string' ? body.id : undefined,
        name: String(body?.name ?? ''),
        portions: Number(body?.portions) || 1,
        category: body?.category || 'meal',
        items: Array.isArray(body?.items) ? body.items : [],
      });
      return NextResponse.json({ food: recipe }, { status: 201 });
    }

    const food = createCustomFood({
      name: String(body?.name ?? ''),
      brand: typeof body?.brand === 'string' ? body.brand : null,
      barcode: typeof body?.barcode === 'string' ? body.barcode : null,
      category: body?.category || 'other',
      base_unit: body?.base_unit === 'ml' ? 'ml' : 'g',
      calories_per_100: Number(body?.calories_per_100) || 0,
      protein_per_100: Number(body?.protein_per_100) || 0,
      carbs_per_100: Number(body?.carbs_per_100) || 0,
      fat_per_100: Number(body?.fat_per_100) || 0,
      fiber_per_100: Number(body?.fiber_per_100) || 0,
      servings: Array.isArray(body?.servings) ? body.servings : [],
    });
    return NextResponse.json({ food }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
