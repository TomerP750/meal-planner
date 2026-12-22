import { useSearchParams } from "react-router-dom";
import { z } from "zod";

const DATE_PARAM = "date";
const isoDateSchema = z.iso.date();

export function useSelectedDate(todayIsoDate: string) {
    const [searchParams, setSearchParams] = useSearchParams();
    const parsedDate = isoDateSchema.safeParse(searchParams.get(DATE_PARAM));
    const selectedDate = parsedDate.success ? parsedDate.data : todayIsoDate;

    function selectDate(date: string) {
        const nextParams: Record<string, string> = date === todayIsoDate ? {} : { [DATE_PARAM]: date };
        // Replaces the history entry, so Back leaves the dashboard instead of undoing each click.
        setSearchParams(nextParams, { replace: true });
    }

    return { selectedDate, selectDate };
}
