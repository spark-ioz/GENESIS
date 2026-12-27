export const ICON: Record<string, string> = {
  pipeline: '<path d="M6 30h34a8 8 0 0 1 8 8v22h46"/><path d="M6 50h24v16h50"/><rect x="52" y="24" width="10" height="14" rx="2"/><path d="M57 24v-6M52 18h10"/>',
  bridge: '<path d="M6 64h108"/><path d="M14 64c10-34 34-34 46-34s36 0 46 34"/><path d="M30 64V44M45 64V34M60 64V32M75 64V34M90 64V44"/><path d="M6 64v10M114 64v10"/>',
  engine: '<rect x="22" y="30" width="62" height="36" rx="5"/><path d="M34 30v-10h12v10M54 30v-10h12v10M84 42h14l8 8v8H84"/><circle cx="46" cy="48" r="8"/><path d="M22 54h-10"/>',
  tank: '<ellipse cx="60" cy="26" rx="30" ry="9"/><path d="M30 26v44c0 5 13 9 30 9s30-4 30-9V26"/><path d="M30 48c0 5 13 9 30 9s30-4 30-9"/><path d="M96 34v28M92 38l4-4 4 4"/>',
  turbine: '<path d="M60 36l-4 46h8z"/><circle cx="60" cy="34" r="4"/><path d="M60 30C58 18 58 10 60 4c4 8 4 16 0 26zM56 36C46 40 38 46 32 56c10 0 18-4 26-16zM64 36c10 4 18 10 24 20-10 0-18-4-26-16z"/><path d="M40 82h40"/>',
  dam: '<path d="M20 12h22l24 66H6z" transform="translate(30 0)"/><path d="M6 36q8-5 16 0t16 0M6 50q8-5 16 0t16 0M6 64q8-5 16 0t16 0"/><path d="M52 82h62"/><path d="M86 82V70M98 82V70"/>',
  vessel: '<rect x="14" y="26" width="92" height="36" rx="18"/><path d="M34 62v14M86 62v14M24 76h20M76 76h20"/><path d="M60 26v-10M54 16h12"/><path d="M40 40h40"/>',
};
export const NAME: Record<string, string> = { pipeline: 'Pipeline', bridge: 'Bridge', engine: 'Engine', tank: 'Tank', turbine: 'Wind turbine', dam: 'Dam', vessel: 'Pressure vessel' };
export const TITLE: Record<string, string> = { pipeline: 'Buried water main', bridge: 'Deck-arch bridge', engine: 'Diesel generator set', tank: 'Steel storage tank', turbine: 'Wind turbine', dam: 'Concrete gravity dam', vessel: 'Pressure vessel' };
