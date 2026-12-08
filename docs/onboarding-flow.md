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
        S4["4 · Eating style<br/>meals/day 3–6, snack,<br/>emphasis per meal, diet, variety"]
        S5["5 · My Foods<br/>pick from catalog or custom,<br/>enter what you pay"]
        S6["6 · Budget<br/>weekly amount"]
        WARN["Warn if budget looks too low<br/>for targets with these prices"]

        S1 --> S2 --> S3
        S3 --> EST
        EST -- yes --> CALC --> S4
        EST -- no, enter my own --> S4
        S4 --> S5 --> S6
        S6 -.-> WARN
    end

    CAT[("FoodReference<br/>seeded catalog")]
    CAT -. "filtered by diet type" .-> S5

    S6 --> SUBMIT["Submit onboarding<br/>one transaction: all rows or none"]

    subgraph db["Database rows created"]
        U[("User")]
        BM[("BodyMeasurements")]
        NT[("NutritionTargets")]
        PS[("PlannerSettings")]
        UF[("UserFood ×N")]
        B[("Budget")]
    end

    SUBMIT --> U & BM & NT & PS & UF & B

    PLANNER["Planner page<br/>'Generate weekly meal plan' button<br/>(no automatic plan after signup)"]
    SUBMIT --> PLANNER
    GEN["Generate weekly plan<br/>first time: user clicks the button<br/>later weeks: button or automatic"]
    PLANNER --> GEN
    NT --> GEN
    PS --> GEN
    UF --> GEN
    B --> GEN

    subgraph plan["Plan (not modeled yet)"]
        MP[("MealPlan<br/>week start, copied inputs,<br/>total cost, status")]
        PM[("PlannedMeal<br/>day 0–6, slot")]
        PMI[("PlannedMealItem<br/>copied food, quantity, price")]
        MP --> PM --> PMI
    end

    GEN -.-> MP

    classDef future stroke-dasharray: 5 5
    class MP,PM,PMI,GEN future
```

## Entities

```mermaid
erDiagram
    User ||--|| BodyMeasurements : "has (step 2)"
    User ||--|| NutritionTargets : "has (step 3)"
    User ||--|| PlannerSettings : "has (step 4)"
    User ||--o{ UserFood : "owns (step 5)"
    User ||--|| Budget : "has (step 6)"
    FoodReference |o--o{ UserFood : "copied into"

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
    NutritionTargets {
        uuid userId FK,UK
        GoalType goalType "intent only"
        float targetKcal
        float proteinG
        float carbsG
        float fatG
    }
    PlannerSettings {
        uuid userId FK,UK
        int mealsPerDay "3-6"
        bool includeSnack
        MacroEmphasis_list mealEmphases "one per slot"
        DietType dietType
        VarietyStyle varietyStyle
    }
    FoodReference {
        uuid id PK
        string name UK
        FoodCategory category
        NutritionBasis basis "per 100 g or per unit"
        float kcal_proteinG_carbsG_fatG
        MealSlot_list slots
        DietType_list dietTypes
        float portionStep_min_max
    }
    UserFood {
        uuid id PK
        uuid userId FK
        uuid foodReferenceId FK "null if custom"
        string name
        NutritionBasis basis
        float kcal_proteinG_carbsG_fatG "copied"
        decimal price
        float priceQuantity
        datetime priceDate
    }
    Budget {
        uuid userId FK,UK
        decimal weeklyAmount
    }
```
