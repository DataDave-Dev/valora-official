export type CountryOption = {
  code: string;
  name: string;
  currency: string;
  currencyName: string;
};

export const COUNTRY_OPTIONS: ReadonlyArray<CountryOption> = [
  { code: "MX", name: "Mexico", currency: "MXN", currencyName: "Peso mexicano" },
  { code: "US", name: "Estados Unidos", currency: "USD", currencyName: "Dolar estadounidense" },
  { code: "AR", name: "Argentina", currency: "ARS", currencyName: "Peso argentino" },
  { code: "CO", name: "Colombia", currency: "COP", currencyName: "Peso colombiano" },
  { code: "CL", name: "Chile", currency: "CLP", currencyName: "Peso chileno" },
  { code: "PE", name: "Peru", currency: "PEN", currencyName: "Sol peruano" },
  { code: "ES", name: "Espana", currency: "EUR", currencyName: "Euro" },
  { code: "BR", name: "Brasil", currency: "BRL", currencyName: "Real brasileno" },
  { code: "UY", name: "Uruguay", currency: "UYU", currencyName: "Peso uruguayo" },
];
