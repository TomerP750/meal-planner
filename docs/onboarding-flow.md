# Onboarding flow and entities

How onboarding turns into database rows, and what plan generation reads.
Source of truth: `PRD.md` and `mealplanner-api/prisma/schema/`.

## Flow

Onboarding is all-or-nothing: the steps keep their values in the browser, and
the final submit creates every row in one transaction (PRD FR-1). Dashed boxes
are not modeled yet.

```mermaid
flowchart TD
    subgraph wizard["Onboarding wizard (web, state kept in the browser)"]
        S1["1 · Account<br/>name, email, password"]
        S2["2 · Body measurements<br/>age, height, weight,<br/>activity level, equation option"]
        S3["3 · Goal and targets<br/>goal type + daily kcal, P, C, F"]
        EST{{"Estimate my calories?"}}
        CALC["Mifflin–St Jeor × activity factor<br/>→ suggested targets, user edits"]
        S4["4 · Eating style<br/>meals/day 3–6, snack,<br/>diet, variety"]
        S5["5 · Foods to avoid<br/>allergen groups and<br/>catalog foods"]
        S6["6 · Budget<br/>weekly amount"]
        WARN["Warn if budget looks too low<br/>for targets at catalog prices"]

        S1 --> S2 --> S3
        S3 --> EST
        EST -- yes --> CALC --> S4
        EST -- no, enter my own --> S4
        S4 --> S5 --> S6
        S6 -.-> WARN
    end

    CAT[("CatalogFood<br/>seeded catalog")]
    CAT -. "filtered by diet type" .-> S5

    S6 --> SUBMIT["Submit onboarding<br/>one transaction: all rows or none"]

    subgraph db["Database rows created"]
        U[("User")]
        BM[("BodyMeasurements")]
        PS[("PlannerSettings<br/>targets, eating style,<br/>foods to avoid, budget")]
    end

    SUBMIT --> U & BM & PS

    PLANNER["Planner page<br/>'Generate weekly meal plan' button<br/>(no automatic plan after signup)"]
    SUBMIT --> PLANNER
    GEN["Generate weekly plan<br/>first time: user clicks the button<br/>later weeks: button or automatic"]
    PLANNER --> GEN
    PS --> GEN
    CAT --> GEN

    subgraph plan["Plan"]
        MP[("MealPlan<br/>week start (Sunday), copied inputs,<br/>status, saved or draft")]
        PM[("PlannedMeal<br/>day 0–6, mealtime, name, steps")]
        PMI[("PlannedMealItem<br/>copied food, quantity, price")]
        MP --> PM --> PMI
    end

    GEN -.-> MP

    classDef future stroke-dasharray: 5 5
    class GEN future
```

## Entities

```mermaid
erDiagram
    User ||--|| BodyMeasurements : "has (step 2)"
    User ||--|| PlannerSettings : "has (steps 3, 4, 6)"
    PlannerSettings }o--o{ CatalogFood : "avoids (step 5)"

    User {
        uuid id PK
        string firstName
        string lastName
        string email UK
        string passwordHash
        Role role
    }
    BodyMeasurements {
        uuid userId FK,UK
        float heightCm
        float weightKg
        int age "19-78"
        ActivityLevel activityLevel
        EquationOption equationOption
    }
    PlannerSettings {
        uuid userId FK,UK
        GoalType goalType "intent only"
        float targetKcal
        float proteinG
        float carbsG
        float fatG
        int mealsPerDay "3-6"
        bool includeSnack
        DietType dietType
        VarietyStyle varietyStyle
        Allergen_list avoidedAllergens
        decimal weeklyBudget
        bool isAutoGenerateEnabled "chosen at sign-up, off by default"
    }
    CatalogFood {
        uuid id PK
        string name UK
        FoodCategory category
        NutritionBasis measuredPer "per 100 g or per unit"
        float kcal_proteinG_carbsG_fatG
        MealTime_list mealTimes
        DietType_list dietTypes
        Allergen_list allergens
        decimal estimatedPrice
        float portionStep_min_max
    }
```
