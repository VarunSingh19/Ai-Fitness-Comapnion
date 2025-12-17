import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI: GoogleGenerativeAI | null = null;

export const initializeGemini = (apiKey: string) => {
  genAI = new GoogleGenerativeAI(apiKey);
};

const FALLBACK_MODELS = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'] as const;

export const getGeminiModel = (modelIndex: number = 0) => {
  if (!genAI) {
    throw new Error('Gemini AI not initialized. Please set your API key first.');
  }
  const model = FALLBACK_MODELS[modelIndex] || FALLBACK_MODELS[0];
  console.log(`[Gemini] Using model: ${model}`);
  return genAI.getGenerativeModel({ model });
};

export const analyzeFoodImage = async (imageBase64: string, modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
  
  const prompt = `Analyze this food image in detail. Provide a JSON response with the following structure:
{
  "foodItems": ["item1", "item2"],
  "calories": estimated_total_calories_number,
  "protein": grams_number,
  "carbs": grams_number,
  "fats": grams_number,
  "portionSize": "small|medium|large",
  "healthScore": 1-10_rating,
  "mealType": "breakfast|lunch|dinner|snack",
  "detailedBreakdown": "detailed description of the meal and nutrition"
}

Be as accurate as possible with calorie and macro estimates.`;

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        data: imageBase64,
        mimeType: 'image/jpeg',
      },
    },
  ]);

    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse AI response');
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      console.log(`[Gemini] Trying fallback model...`);
      return analyzeFoodImage(imageBase64, modelIndex + 1);
    }
    throw error;
  }
};

export const reverseEngineerRecipe = async (imageBase64: string, foodDescription: string, modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
  
  const prompt = `This is a photo of: ${foodDescription}

Reverse engineer this recipe. Provide a JSON response:
{
  "recipe": {
    "ingredients": [{"item": "ingredient", "quantity": "amount"}],
    "steps": ["step 1", "step 2"],
    "cookingMethods": ["method1", "method2"],
    "estimatedPrepTime": minutes,
    "estimatedCost": dollars
  },
  "healthierAlternative": {
    "modifications": ["change 1", "change 2"],
    "calorieReduction": number,
    "macroAdjustments": {"protein": number, "carbs": number, "fats": number},
    "recipe": {
      "ingredients": [{"item": "ingredient", "quantity": "amount"}],
      "steps": ["step 1", "step 2"],
      "cookingMethods": ["method1"],
      "estimatedPrepTime": minutes,
      "estimatedCost": dollars
    }
  }
}

Make the healthier version 15-20% lower in calories while maintaining great taste.`;

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        data: imageBase64,
        mimeType: 'image/jpeg',
      },
    },
  ]);

    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse recipe response');
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      console.log(`[Gemini] Trying fallback model...`);
      return reverseEngineerRecipe(imageBase64, foodDescription, modelIndex + 1);
    }
    throw error;
  }
};

export const analyzeExerciseForm = async (exerciseName: string, imageBase64?: string): Promise<any> => {
  const model = getGeminiModel();
  
  const parts: any[] = [
    `Analyze the exercise form for: ${exerciseName}

Provide a JSON response:
{
  "exerciseName": "name",
  "muscleGroups": ["muscle1", "muscle2"],
  "formQualityScore": 1-10,
  "detectedIssues": [
    {
      "severity": "minor|moderate|severe",
      "bodyPart": "part",
      "description": "what's wrong",
      "correction": "how to fix"
    }
  ],
  "injuryRisk": "low|moderate|high",
  "corrections": ["tip 1", "tip 2", "tip 3"]
}

If no image is provided, give general form tips for this exercise.`
  ];

  if (imageBase64) {
    parts.push({
      inlineData: {
        data: imageBase64,
        mimeType: 'image/jpeg',
      },
    });
  }

  const result = await model.generateContent(parts);
  const response = result.response.text();
  const jsonMatch = response.match(/\{[\s\S]*\}/);
  
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  
  throw new Error('Failed to parse exercise analysis');
};

export const getDailyInsights = async (progressData: any[]): Promise<string[]> => {
  const model = getGeminiModel();
  
  const prompt = `Analyze this user's fitness data from the past 7 days:

${JSON.stringify(progressData, null, 2)}

Provide 3-4 actionable insights as a JSON array of strings:
["insight 1", "insight 2", "insight 3"]

Focus on:
- Patterns in calorie/macro intake
- Consistency trends
- Areas for improvement
- Positive reinforcement

Be specific, encouraging, and actionable.`;

  const result = await model.generateContent(prompt);
  const response = result.response.text();
  const jsonMatch = response.match(/\[[\s\S]*\]/);
  
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  
  return ['Keep up the great work! Track consistently for better insights.'];
};

export const generateWeeklyInsights = async (profile: any, dailyLogs: any[]): Promise<any> => {
  const model = getGeminiModel();
  
  const prompt = `Analyze this user's weekly fitness data:

User Profile:
- Goals: ${profile.goals.join(', ')}
- Target Weight: ${profile.targetWeight}kg
- Daily Targets: ${profile.dailyCalories}cal, ${profile.dailyProtein}g protein

Weekly Logs (${dailyLogs.length} days):
${JSON.stringify(dailyLogs.map(log => ({
  date: log.date,
  calories: log.caloriesConsumed,
  protein: log.proteinConsumed,
  weight: log.weight,
  sleepQuality: log.sleepQuality,
  energyLevel: log.energyLevel,
  workoutCompleted: log.workoutCompleted
})), null, 2)}

Provide a comprehensive analysis as JSON:
{
  "insights": [
    "Key insight 1 about their progress",
    "Key insight 2 about patterns",
    "Key insight 3 about opportunities"
  ],
  "patterns": [
    {
      "type": "weight_loss|workout_performance|meal_timing|consistency|sleep_impact",
      "description": "Pattern description",
      "impact": "positive|negative|neutral",
      "actionable": "What they should do about it"
    }
  ],
  "recommendations": [
    "Specific recommendation 1",
    "Specific recommendation 2",
    "Specific recommendation 3"
  ]
}

Be specific, data-driven, and actionable. Identify correlations between sleep, nutrition, and performance.`;

  const result = await model.generateContent(prompt);
  const response = result.response.text();
  const jsonMatch = response.match(/\{[\s\S]*\}/);
  
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }
  
  return {
    insights: ['Continue tracking for more detailed insights!'],
    patterns: [],
    recommendations: ['Stay consistent with daily logging']
  };
};

export const analyzeSupplementStack = async (supplements: any[], profile: any, modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
    
    const prompt = `Analyze this supplement stack for user:

User Profile:
- Goals: ${profile.goals.join(', ')}
- Age: ${profile.age}
- Activity Level: ${profile.activityLevel}

Current Supplements:
${JSON.stringify(supplements, null, 2)}

Provide analysis as JSON:
{
  "overallRating": 1-10,
  "synergies": [{"supplements": ["name1", "name2"], "effect": "description"}],
  "conflicts": [{"supplements": ["name1", "name2"], "issue": "description", "severity": "minor|moderate|severe"}],
  "timingRecommendations": [{"supplement": "name", "optimalTime": "time", "reason": "why"}],
  "dosageOptimization": [{"supplement": "name", "currentDose": "dose", "recommendedDose": "dose", "reason": "why"}],
  "costEffectiveness": "analysis of value",
  "recommendations": ["suggestion 1", "suggestion 2"],
  "toAdd": ["supplement to consider"],
  "toRemove": ["supplement to remove"]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse supplement analysis');
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      return analyzeSupplementStack(supplements, profile, modelIndex + 1);
    }
    throw error;
  }
};

export const optimizeMealTiming = async (profile: any, workoutSchedule: any[], mealsHistory: any[], modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
    
    const prompt = `Optimize meal timing for this user:

Profile:
- Goals: ${profile.goals.join(', ')}
- Workout times: ${JSON.stringify(workoutSchedule)}
- Sleep schedule: ${profile.sleepSchedule?.bedtime || '22:00'} - ${profile.sleepSchedule?.wakeTime || '06:00'}

Recent meal patterns:
${JSON.stringify(mealsHistory.slice(0, 14), null, 2)}

Provide optimized meal timing plan as JSON:
{
  "mealWindows": [
    {
      "meal": "breakfast|lunch|dinner|pre_workout|post_workout",
      "optimalTime": "HH:MM",
      "macroFocus": {"protein": percent, "carbs": percent, "fats": percent},
      "reason": "why this timing"
    }
  ],
  "fastingWindow": {"start": "HH:MM", "end": "HH:MM", "duration": hours},
  "preWorkoutTiming": "timing recommendation",
  "postWorkoutTiming": "timing recommendation",
  "insights": ["insight 1", "insight 2"],
  "expectedBenefits": ["benefit 1", "benefit 2"]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse meal timing optimization');
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      return optimizeMealTiming(profile, workoutSchedule, mealsHistory, modelIndex + 1);
    }
    throw error;
  }
};

export const predictBodyRecomposition = async (profile: any, progressHistory: any[], modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
    
    const prompt = `Predict body recomposition for this user:

Current Stats:
- Weight: ${profile.weight}kg
- Target: ${profile.targetWeight}kg
- Body Fat: ${profile.bodyFatPercentage || 'unknown'}%
- Goals: ${profile.goals.join(', ')}

Progress History (${progressHistory.length} entries):
${JSON.stringify(progressHistory.map(p => ({
  date: p.date,
  weight: p.weight,
  calories: p.caloriesConsumed,
  workoutCompleted: p.workoutCompleted
})).slice(-30), null, 2)}

Provide realistic predictions as JSON:
{
  "predictions": [
    {
      "weeks": 4,
      "predictedWeight": number,
      "predictedBodyFat": number,
      "muscleMassChange": number,
      "fatLossProjection": number,
      "description": "detailed projection"
    },
    {"weeks": 8, ...},
    {"weeks": 12, ...}
  ],
  "weeklyRate": {"weight": number, "fat": number},
  "recommendations": ["recommendation 1", "recommendation 2"],
  "confidence": "high|medium|low",
  "assumptions": ["assumption 1", "assumption 2"]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse body recomposition prediction');
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      return predictBodyRecomposition(profile, progressHistory, modelIndex + 1);
    }
    throw error;
  }
};

export const generateWorkoutSplit = async (profile: any, preferences: any, modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
    
    const prompt = `Generate optimal workout split:

User Profile:
- Goals: ${profile.goals.join(', ')}
- Experience: ${preferences.experienceLevel || 'intermediate'}
- Available days: ${preferences.daysPerWeek || 4}
- Equipment: ${preferences.equipment || 'full gym'}
- Time per session: ${preferences.timePerSession || 60} minutes

Provide workout split as JSON:
{
  "splitName": "name of split",
  "splitType": "push_pull_legs|upper_lower|full_body|bro_split",
  "workouts": [
    {
      "dayName": "Day 1: Push",
      "exercises": [
        {
          "name": "exercise name",
          "sets": number,
          "reps": "8-12",
          "restTime": seconds,
          "muscleGroups": ["chest", "shoulders"],
          "notes": "form tips"
        }
      ],
      "estimatedDuration": minutes
    }
  ],
  "progression": "how to progress weekly",
  "deloadProtocol": "when and how to deload",
  "notes": ["important note 1", "note 2"]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse workout split');
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      return generateWorkoutSplit(profile, preferences, modelIndex + 1);
    }
    throw error;
  }
};

export const generateMealPrepPlan = async (profile: any, preferences: any, modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
    
    const prompt = `Generate meal prep plan:

User Profile:
- Daily calories: ${profile.dailyCalories}
- Protein: ${profile.dailyProtein}g
- Carbs: ${profile.dailyCarbs}g
- Fats: ${profile.dailyFats}g
- Goals: ${profile.goals.join(', ')}
- Dietary preferences: ${profile.dietaryPreferences.join(', ')}
- Allergies: ${profile.allergies.join(', ')}

Preferences:
- Days to prep: ${preferences.days || 5}
- Meals per day: ${preferences.mealsPerDay || 3}
- Budget: ${preferences.budget || 50}
- Cooking equipment: ${preferences.equipment || 'standard kitchen'}

Provide meal prep plan as JSON:
{
  "totalPrepTime": minutes,
  "totalCost": dollars,
  "groceryList": [
    {"item": "name", "quantity": "amount", "estimatedCost": dollars, "category": "protein|carbs|vegetables|etc"}
  ],
  "recipes": [
    {
      "name": "recipe name",
      "servings": number,
      "prepTime": minutes,
      "cookTime": minutes,
      "ingredients": [{"item": "name", "quantity": "amount"}],
      "steps": ["step 1", "step 2"],
      "macrosPerServing": {"calories": number, "protein": number, "carbs": number, "fats": number},
      "storageInstructions": "how to store",
      "reheatingInstructions": "how to reheat"
    }
  ],
  "mealSchedule": [
    {
      "day": "Monday",
      "meals": [{"meal": "breakfast", "recipe": "recipe name", "portions": number}]
    }
  ],
  "prepOrder": ["1. Start rice cooker", "2. Prep vegetables"],
  "tips": ["tip 1", "tip 2"]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Failed to parse meal prep plan');
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      return generateMealPrepPlan(profile, preferences, modelIndex + 1);
    }
    throw error;
  }
};

export const detectPlateau = async (profile: any, progressHistory: any[], modelIndex: number = 0): Promise<any> => {
  try {
    const model = getGeminiModel(modelIndex);
    
    const prompt = `Detect and analyze plateau:

User Profile:
- Goals: ${profile.goals.join(', ')}
- Current weight: ${profile.weight}kg
- Target: ${profile.targetWeight}kg

Progress History (last 8 weeks):
${JSON.stringify(progressHistory.slice(-56), null, 2)}

Analyze for plateau and provide solution as JSON:
{
  "plateauDetected": boolean,
  "plateauType": "weight|strength|both|none",
  "plateauDuration": weeks,
  "possibleCauses": [
    {"cause": "metabolic adaptation", "likelihood": "high|medium|low", "evidence": "what shows this"}
  ],
  "interventions": [
    {
      "name": "Diet Break",
      "description": "detailed description",
      "duration": "2 weeks",
      "steps": ["step 1", "step 2"],
      "expectedOutcome": "what to expect"
    }
  ],
  "recommendations": ["recommendation 1", "recommendation 2"],
  "preventionStrategies": ["strategy 1", "strategy 2"]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return {
      plateauDetected: false,
      plateauType: 'none',
      plateauDuration: 0,
      possibleCauses: [],
      interventions: [],
      recommendations: ['Continue current protocol'],
      preventionStrategies: []
    };
  } catch (error) {
    console.error(`[Gemini] Model ${FALLBACK_MODELS[modelIndex]} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      return detectPlateau(profile, progressHistory, modelIndex + 1);
    }
    throw error;
  }
};

export const analyzeWithGemini = async (prompt: string, apiKey: string, imageUri?: string, modelIndex: number = 0): Promise<string> => {
  const modelName = FALLBACK_MODELS[modelIndex] || FALLBACK_MODELS[0];
  console.log(`[Gemini] analyzeWithGemini using model: ${modelName}`);
  
  try {
    const genAIInstance = new GoogleGenerativeAI(apiKey);
    const model = genAIInstance.getGenerativeModel({ model: modelName });
  
  if (imageUri) {
    const response = await fetch(imageUri);
    const blob = await response.blob();
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        resolve(base64String.split(',')[1]);
      };
      reader.readAsDataURL(blob);
    });
    
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64,
          mimeType: 'image/jpeg',
        },
      },
    ]);
    
    return result.response.text();
  }
    
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error(`[Gemini] Model ${modelName} failed:`, error);
    if (modelIndex < FALLBACK_MODELS.length - 1) {
      console.log(`[Gemini] Trying fallback model...`);
      return analyzeWithGemini(prompt, apiKey, imageUri, modelIndex + 1);
    }
    throw error;
  }
};
