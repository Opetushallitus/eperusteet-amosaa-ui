<template>
  <EpEditointi
    v-if="editointiStore"
    :store="editointiStore"
    :muokkaus-oikeustarkastelu="{ oikeus: 'muokkaus', kohde: 'toteutussuunnitelma' }"
  >
    <template #header="{ data }">
      <h2 class="m-0">
        {{ $kaanna(data.koulutuksenosa.nimi) }}
      </h2>
    </template>
    <template #default="{ isEditing, data: { koulutuksenosa } }">
      <div class="flex flex-wrap w-full">
        <div class="w-full">
          <ep-form-group :label="$t('laajuus')">
            {{ perusteenOsa.laajuusMinimi }} - {{ perusteenOsa.laajuusMaksimi }} {{ $t(koulutuksenOsaLaajuusYksikko(koulutustyyppi)) }}
          </ep-form-group>
        </div>
      </div>
      <div class="flex flex-wrap w-full">
        <div class="w-full md:w-5/6">
          <ep-form-group :label="$t('kuvaus')">
            <EpContent
              v-model="perusteenOsa.kuvaus"
              layout="normal"
              :is-editable="false"
            />
          </ep-form-group>
        </div>
      </div>
      <hr>
      <div class="flex flex-wrap w-full">
        <div class="w-full md:w-5/6">
          <h3 class="mb-4">
            {{ $t(koulutuksenOsaTavoitteetOtsikko(koulutustyyppi)) }}
          </h3>
          <ep-form-group :label="opiskelijaOtsikko(isEditing)">
            <template v-if="perusteenOsa.tavoitteet.length > 0">
              <ul class="mb-0">
                <li
                  v-for="tavoite in perusteenOsa.tavoitteet"
                  :key="tavoite.id"
                >
                  {{ $kaanna(tavoite) }}
                </li>
              </ul>
            </template>
            <template v-if="koulutuksenosa.paikallinenTarkennus && paikallisetTavoitteetListana">
              <EpSortableTextList
                v-model="koulutuksenosa.paikallinenTarkennus.tavoitteet"
                :is-editing="isEditing"
              >
                {{ $t('lisaa-tavoite') }}
              </EpSortableTextList>
            </template>
            <EpKoulutuksenOsaTavoiteryhmat :tavoiteryhmat="perusteenOsa.tavoiteryhmat" />
          </ep-form-group>
          <template v-if="koulutuksenosa.paikallinenTarkennus && !paikallisetTavoitteetListana">
            <ep-form-group :label="$t('paikallinen-teksti')">
              <ep-content
                v-if="isEditing || koulutuksenosa.paikallinenTarkennus.tavoitteetKuvaus"
                v-model="koulutuksenosa.paikallinenTarkennus.tavoitteetKuvaus"
                layout="normal"
                :is-editable="isEditing"
              />
              <EpAlert
                v-if="!isEditing && !koulutuksenosa.paikallinenTarkennus.tavoitteetKuvaus"
                :text="$t('ei-sisaltoa') + '. ' + $t('kirjoita-sisaltoa-valitsemalla-muokkaa') + '.'"
              />
            </ep-form-group>
          </template>
        </div>
      </div>
      <hr>
      <div class="flex flex-wrap w-full">
        <div class="w-full md:w-5/6">
          <ep-form-group>
            <template #label>
              <h3>{{ $t('laaja-alainen-osaaminen') }}</h3>
            </template>
            <EpContent
              v-if="perusteenOsa.laajaAlaisenOsaamisenKuvaus"
              v-model="perusteenOsa.laajaAlaisenOsaamisenKuvaus"
              layout="normal"
              :is-editable="false"
            />
          </ep-form-group>
          <template v-if="koulutuksenosa.paikallinenTarkennus">
            <EpKoodistoTekstillaSelect
              v-model="koulutuksenosa.paikallinenTarkennus.laajaalaisetosaamiset"
              :is-editing="isEditing"
              :store="laajaAlaisetKoodistoStore"
              :teksti-field="'laajaAlaisenOsaamisenKuvaus'"
            >
              {{ $t('lisaa-laaja-alaisen-osaamisen-kuvaus') }}

              <template #lisateksti="{ item }">
                <EpContent
                  v-if="laajaAlaisetKoodilla[item.koodiUri]"
                  v-model="laajaAlaisetKoodilla[item.koodiUri].perusteteksti"
                  layout="normal"
                  :is-editable="false"
                />
              </template>
            </EpKoodistoTekstillaSelect>
            <EpAlert
              v-if="!isEditing && koulutuksenosa.paikallinenTarkennus.laajaalaisetosaamiset.length === 0"
              :text="$t('ei-sisaltoa') + '. ' + $t('kirjoita-sisaltoa-valitsemalla-muokkaa') + '.'"
            />
          </template>
        </div>
      </div>
      <hr v-if="!onTelma">
      <div v-if="!onTelma" class="flex flex-wrap w-full">
        <div class="w-full md:w-5/6">
          <ep-form-group>
            <template #label>
              <h3>
                {{ $t('keskeinen-sisalto') }}
              </h3>
            </template>
            <EpContent
              v-if="perusteenOsa.keskeinenSisalto"
              v-model="perusteenOsa.keskeinenSisalto"
              layout="normal"
              :is-editable="false"
            />
          </ep-form-group>
          <template v-if="koulutuksenosa.paikallinenTarkennus">
            <ep-form-group :label="$t('paikallinen-teksti')">
              <ep-content
                v-if="isEditing || koulutuksenosa.paikallinenTarkennus.keskeinenSisalto"
                v-model="koulutuksenosa.paikallinenTarkennus.keskeinenSisalto"
                layout="normal"
                :is-editable="isEditing"
              />
              <EpAlert
                v-if="!isEditing && !koulutuksenosa.paikallinenTarkennus.keskeinenSisalto"
                :text="$t('ei-sisaltoa') + '. ' + $t('kirjoita-sisaltoa-valitsemalla-muokkaa') + '.'"
              />
            </ep-form-group>
          </template>
        </div>
      </div>
      <hr v-if="!onTelma">
      <div v-if="!onTelma" class="flex flex-wrap w-full">
        <div class="w-full md:w-5/6">
          <ep-form-group>
            <template #label>
              <h3>
                {{ $t('arviointi-teksti') }}
              </h3>
            </template>
            <EpContent
              v-if="perusteenOsa.arvioinninKuvaus"
              v-model="perusteenOsa.arvioinninKuvaus"
              layout="normal"
              :is-editable="false"
            />
          </ep-form-group>
          <template v-if="koulutuksenosa.paikallinenTarkennus">
            <ep-form-group :label="$t('paikallinen-teksti')">
              <ep-content
                v-if="isEditing || koulutuksenosa.paikallinenTarkennus.arvioinninKuvaus"
                v-model="koulutuksenosa.paikallinenTarkennus.arvioinninKuvaus"
                layout="normal"
                :is-editable="isEditing"
              />
              <EpAlert
                v-if="!isEditing && !koulutuksenosa.paikallinenTarkennus.arvioinninKuvaus"
                :text="$t('ei-sisaltoa') + '. ' + $t('kirjoita-sisaltoa-valitsemalla-muokkaa') + '.'"
              />
            </ep-form-group>
          </template>
        </div>
      </div>
      <template v-if="koulutuksenosa.paikallinenTarkennus && (isEditing || koulutuksenosa.paikallinenTarkennus.koulutuksenJarjestajat.length > 0)">
        <hr>
        <div class="flex flex-wrap w-full">
          <div class="w-full md:w-5/6">
            <ep-form-group>
              <template #label>
                <h3>
                  {{ $t('koulutuksen-jarjestajat') }}
                </h3>
              </template>

              <EpKoulutuksenJarjestajaSelect
                v-model="koulutuksenosa.paikallinenTarkennus.koulutuksenJarjestajat"
                :is-editing="isEditing"
              />
            </ep-form-group>
          </div>
        </div>
      </template>
    </template>
  </EpEditointi>
  <EpSpinner
    v-else
    class="my-3"
  />
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import * as _ from 'lodash';

import EpSpinner from '@shared/components/EpSpinner/EpSpinner.vue';
import EpEditointi from '@shared/components/EpEditointi/EpEditointi.vue';
import EpContent from '@shared/components/EpContent/EpContent.vue';
import EpAlert from '@shared/components/EpAlert/EpAlert.vue';
import EpKoodistoTekstillaSelect from '@shared/components/EpKoodistoSelect/EpKoodistoTekstillaSelect.vue';
import EpSortableTextList from '@shared/components/EpSortableTextList/EpSortableTextList.vue';
import EpKoulutuksenOsaTavoiteryhmat from '@shared/components/EpKoulutuksenosa/EpKoulutuksenOsaTavoiteryhmat.vue';
import EpKoulutuksenJarjestajaSelect from '@shared/components/EpKoulutuksenJarjestajaSelect/EpKoulutuksenJarjestajaSelect.vue';
import EpFormGroup from '@shared/components/forms/EpFormGroup.vue';

import { KuvaStore } from '@/stores/KuvaStore';
import { EditointiStore } from '@shared/components/EpEditointi/EditointiStore';
import { KoulutuksenosaStore } from '@/stores/KoulutuksenosaStore';
import { getKoodistoSivutettuna, KoodistoSelectStore } from '@shared/components/EpKoodistoSelect/KoodistoSelectStore';
import { ToteutussuunnitelmaStore } from '@/stores/ToteutussuunnitelmaStore';
import { Koodisto } from '@shared/api/eperusteet';
import { OpetussuunnitelmaDto, Sisaltoviitteet } from '@shared/api/amosaa';
import { Koulutustyyppi } from '@shared/tyypit';
import { $t, $kaanna } from '@shared/utils/globals';
import { koulutuksenOsaLaajuusYksikko, koulutuksenOsaTavoitteetOtsikko } from '@shared/utils/perusteet';

const props = defineProps<{
  koulutustoimijaId: string;
  toteutussuunnitelmaId: number;
  sisaltoviiteId: number;
  toteutussuunnitelmaStore: ToteutussuunnitelmaStore;
}>();

const route = useRoute();
const instance = getCurrentInstance();

const editointiStore = ref<EditointiStore | null>(null);
const laajaAlaisetOsaamiset = ref<any[]>([]);

const toteutussuunnitelma = computed(() => {
  return props.toteutussuunnitelmaStore.toteutussuunnitelma.value;
});

const versionumero = computed(() => {
  return _.toNumber(route.query.versionumero);
});

const laajaAlaisetKoodilla = computed(() => {
  return _.chain(laajaAlaisetOsaamiset.value)
    .map(lao => {
      return {
        ...lao,
        perusteteksti: lao.perusteteksti || lao.tuvaLaajaAlainenOsaaminen.teksti,
      };
    })
    .keyBy('tuvaLaajaAlainenOsaaminen.nimiKoodi')
    .value();
});

const laajaAlaisetKoodistoStore = new KoodistoSelectStore({
  koodisto: 'tutkintokoulutukseenvalmentavakoulutuslaajaalainenosaaminen',
  async query(query: string, sivu = 0, koodisto) {
    return await getKoodistoSivutettuna(koodisto, query, sivu) as any;
  },
});

const laajaalaisetKoodit = computed(() => {
  return laajaAlaisetKoodistoStore.data.value?.data;
});

const perusteenOsa = computed(() => {
  return editointiStore.value?.data.perusteenOsa || editointiStore.value?.data.koulutuksenosa;
});

const paikallisetTavoitteetListana = computed(() => {
  return editointiStore.value?.data.koulutuksenosa.nimiKoodi === 'koulutuksenosattuva_104';
});

function opiskelijaOtsikko(isEditing: boolean) {
  const paikallinenTarkennus = editointiStore.value?.data.koulutuksenosa.paikallinenTarkennus;
  const paikallinenListaNakyvissa = paikallisetTavoitteetListana.value && paikallinenTarkennus != null
    && (isEditing || paikallinenTarkennus.tavoitteet?.length > 0);
  return perusteenOsa.value?.tavoitteet?.length > 0 || paikallinenListaNakyvissa ? $t('opiskelija') : undefined;
}

const fetch = async () => {
  editointiStore.value = new EditointiStore(
    new KoulutuksenosaStore(
      props.toteutussuunnitelmaId,
      props.koulutustoimijaId,
      props.sisaltoviiteId,
      versionumero.value,
      props.toteutussuunnitelmaStore.toteutussuunnitelma.value as OpetussuunnitelmaDto));
};

onMounted(async () => {
  laajaAlaisetOsaamiset.value = (await Sisaltoviitteet.getSisaltoviitteeTyypilla(props.toteutussuunnitelmaId, 'laajaalainenosaaminen', props.koulutustoimijaId)).data;
});

watch(() => props.sisaltoviiteId, () => {
  fetch();
}, { immediate: true });

watch(versionumero, () => {
  fetch();
}, { immediate: true });

watch(toteutussuunnitelma, () => {
  fetch();
}, { immediate: true });
const koulutustyyppi = computed(() => toteutussuunnitelma.value?.koulutustyyppi);
const onTelma = computed(() => koulutustyyppi.value === Koulutustyyppi.telmavalmentava);

</script>

<style scoped lang="scss">

</style>
