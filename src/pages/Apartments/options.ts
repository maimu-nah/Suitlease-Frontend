import { useEffect, useState } from "react";
import { publicApi } from "../../api";

type Options = { blocks:string[]; floors:number[] };
export function useApartmentOptions() {
  const [options, setOptions] = useState<Options>({ blocks:[], floors:[] });
  useEffect(() => {
    const controller = new AbortController();
    publicApi.get<Options>("/apartment-options", { signal:controller.signal })
      .then(({data}) => {
        if (!controller.signal.aborted && Array.isArray(data.blocks) && Array.isArray(data.floors)) setOptions(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOptions({blocks:["A","B","C"], floors:[1,2,3,4,5]});
      });
    return () => controller.abort();
  }, []);
  return options;
}
