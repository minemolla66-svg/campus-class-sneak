import { queryOptions } from "@tanstack/react-query";
import { getTestPageText } from "./site-texts.functions";

export const testPageTextOptions = queryOptions({
  queryKey: ["site-texts", "text_edit_test"],
  queryFn: () => getTestPageText(),
  staleTime: 0,
});