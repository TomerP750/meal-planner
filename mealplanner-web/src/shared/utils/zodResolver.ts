import { get, set } from "react-hook-form";
import type { FieldErrors, FieldValues, Resolver } from "react-hook-form";
import type { ZodType } from "zod";

/**
 * React Hook Form resolver for a Zod schema, so forms reuse the shared @mealplanner/shared schemas
 * without adding @hookform/resolvers. Reports the first issue per field and, on success, hands
 * the parsed values (trimmed, lower-cased, ...) to the submit handler.
 */
export function zodResolver<Input extends FieldValues, Output extends FieldValues>(
    schema: ZodType<Output, Input>,
): Resolver<Input, unknown, Output> {
    return async (values) => {
        const result = await schema.safeParseAsync(values);
        if (result.success) {
            return { values: result.data, errors: {} };
        }

        const errors: FieldErrors<Input> = {};
        for (const issue of result.error.issues) {
            // Issues without a path (whole-form refinements) go to the form's root error.
            const path = issue.path.length > 0 ? issue.path.map(String).join(".") : "root";
            if (!get(errors, path)) {
                set(errors, path, { type: issue.code, message: issue.message });
            }
        }
        return { values: {}, errors };
    };
}
