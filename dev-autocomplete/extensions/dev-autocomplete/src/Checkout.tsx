import {
  extension,
  AddressAutocompleteSuggestion,
  AddressAutocompleteSuggestOutput,
} from '@shopify/ui-extensions/checkout';
import { concatenateAddress1, concatenateAddress2 } from '@shopify/worldwide';

export interface Street {
  id: string | number;
  city: string;
  street: string;
  zip: string;
  district: string;
  symbol: string;
}

async function getStreets(signal?: AbortSignal): Promise<Street[]> {
  try {
    const res = await fetch(
      'https://aprshtsch.github.io/Israel-Streets-Json/streets.json',
      { signal }
    );

    if (!res.ok) throw new Error(`Failed to fetch streets: ${res.status}`);

    const data = (await res.json()) as Street[];
    return data;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      return [];
    }
    return [];
  }
}

function searchStreets(streets: Street[], query: string): Street[] {
  if (!query || query.length < 2) return [];

const normalizedQuery = query.trim().toLowerCase();

const isNumeric = /^\d+$/.test(normalizedQuery);

return streets
  .filter((street) => {
    const streetName = (street.street || "").trim().toLowerCase();
    const streetSymbol = (street.symbol || "").toString().trim();

    if (isNumeric) {
      return streetSymbol.includes(normalizedQuery);
    } else {
      return streetName.includes(normalizedQuery);
    }
  })
  .slice(0, 10);

}

function createAddressSuggestions(
  streets: Street[],
  query: string
): AddressAutocompleteSuggestion[] {
  return streets.map((street) => {
    const address1 =
      concatenateAddress1({
        countryCode: 'IL',
        streetName: `${street.street}`,
        streetNumber: "",
      }) ?? '';

    const address2 =
      concatenateAddress2({
        countryCode: 'IL',
        line2: '',
        neighborhood: street.district,
      }) ?? '';

    const formattedAddress: AddressAutocompleteSuggestion['formattedAddress'] = {
      address1,
      address2,
      city: street.city,
      zip: String(street.zip).padStart(7, '0'),
      countryCode: 'IL',
      provinceCode: '',
    };

    return {
      id: String(street.id),
      label: `${street.street} ,${street.city} ,${street.district} ,Israel`,
      matchedSubstrings: [
        {
          offset: street.street.toLowerCase().indexOf(query.toLowerCase()),
          length: query.length,
        },
      ].filter((m) => m.offset !== -1),
      formattedAddress,
    };
  });
}

export default extension(
  'purchase.address-autocomplete.suggest',
  async ({ target, signal }): Promise<AddressAutocompleteSuggestOutput> => {
    const { value, field, selectedCountryCode } = target;

    console.log('📦 Autocomplete triggered for:', selectedCountryCode);
    console.log('Field:', field, 'Value:', value);

   
    try {
      const streets = await getStreets(signal);
      const matches = searchStreets(streets, value);
      const suggestions = createAddressSuggestions(matches, value);

      return { suggestions };
    } catch (error) {
      return { suggestions: [] };
    }
  }
);

