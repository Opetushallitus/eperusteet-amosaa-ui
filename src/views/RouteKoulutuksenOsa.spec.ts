import { shallowMount } from '@vue/test-utils';
import { ref } from 'vue';
import { vi } from 'vitest';
import { globalStubs } from '@shared/utils/__tests__/stubs';
import RouteKoulutuksenOsa from './RouteKoulutuksenOsa.vue';

const tavoiteryhmat = [{ otsikko: { fi: 'Tavoiteryhmä' }, tavoitteet: [{ fi: 'Ryhmän tavoite' }] }];
const paikallisetTavoitteet = [{ fi: 'Paikallinen tavoite' }];
const data = {
  perusteenOsa: {
    tavoitteet: [],
    tavoiteryhmat,
  },
  koulutuksenosa: {
    nimiKoodi: 'koulutuksenosattuva_104',
    paikallinenTarkennus: {
      tavoitteet: paikallisetTavoitteet,
      tavoitteetKuvaus: null as { fi: string } | null,
      laajaalaisetosaamiset: [],
      koulutuksenJarjestajat: [],
    },
  },
};

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
}));

vi.mock('@/stores/KoulutuksenosaStore', () => ({
  KoulutuksenosaStore: class {},
}));

vi.mock('@shared/components/EpEditointi/EditointiStore', () => ({
  EditointiStore: class {
    data = data;
  },
}));

vi.mock('@shared/api/amosaa', async (importOriginal) => ({
  ...await importOriginal<typeof import('@shared/api/amosaa')>(),
  Sisaltoviitteet: { getSisaltoviitteeTyypilla: async () => ({ data: [] }) },
}));

function render(ryhmat: typeof tavoiteryhmat, { isEditing = false, tyhjaLista = false } = {}) {
  const ryhmitelty = ryhmat.length > 0;
  data.perusteenOsa.tavoiteryhmat = ryhmat;
  data.koulutuksenosa.nimiKoodi = ryhmitelty ? 'koulutuksenosattuva_101' : 'koulutuksenosattuva_104';
  data.koulutuksenosa.paikallinenTarkennus.tavoitteet = ryhmitelty || tyhjaLista ? [] : paikallisetTavoitteet;
  data.koulutuksenosa.paikallinenTarkennus.tavoitteetKuvaus = ryhmitelty ? { fi: 'Paikallinen tavoitekuvaus' } : null;
  return shallowMount(RouteKoulutuksenOsa, {
    props: {
      koulutustoimijaId: '1',
      toteutussuunnitelmaId: 1,
      sisaltoviiteId: 1,
      toteutussuunnitelmaStore: { toteutussuunnitelma: ref({ koulutustyyppi: ryhmitelty ? 'koulutustyyppi_32' : 'koulutustyyppi_40' }) } as never,
    },
    global: {
      ...globalStubs,
      stubs: {
        ...globalStubs.stubs,
        EpEditointi: {
          props: ['store'],
          template: '<div><slot :data="store.data" :is-editing="isEditing" /></div>',
          setup: () => ({ isEditing }),
        },
        EpFormGroup: { props: ['label'], template: '<div><span v-if="label">{{ label }}</span><slot /></div>' },
        EpKoulutuksenOsaTavoiteryhmat: false,
        EpHeading: false,
        EpSortableTextList: false,
        'ep-content': { props: ['modelValue'], template: '<div>{{ modelValue?.fi }}</div>' },
        VueDraggable: { template: '<div><slot /></div>' },
        EpInput: { props: ['modelValue'], template: '<input :value="modelValue?.fi">' },
      },
    },
  });
}

describe('RouteKoulutuksenOsa', () => {
  it('shows TELMA objective groups and the local description without the student heading', () => {
    const text = render(tavoiteryhmat).text();
    expect(text).not.toContain('opiskelija');
    expect(text).toContain('Paikallinen tavoitekuvaus');
    expect(text).toContain('Tavoiteryhmä');
    expect(text).toContain('Ryhmän tavoite');
  });

  it('shows the heading when editing the flat local TUVA list', () => {
    const wrapper = render([], { isEditing: true });
    expect(wrapper.text()).toContain('opiskelija');
    expect(wrapper.get<HTMLInputElement>('input').element.value).toBe('Paikallinen tavoite');
  });

  it('shows the student heading when the only objectives are a flat local TUVA list', () => {
    const text = render([]).text();
    expect(text).toContain('opiskelija');
    expect(text).toContain('Paikallinen tavoite');
  });

  it('only shows the heading for an empty list in edit mode', () => {
    expect(render([], { tyhjaLista: true }).text()).not.toContain('opiskelija');
    expect(render([], { tyhjaLista: true, isEditing: true }).text()).toContain('opiskelija');
  });
});
