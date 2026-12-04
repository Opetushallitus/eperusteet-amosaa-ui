import { Perusteet, Sisaltoviitteet, Koodistot, Arviointiasteikot, SisaltoviiteMatalaDto, OmaOsaAlueDtoTyyppiEnum, Matala, SisaltoViiteLinkittavaDto } from '@shared/api/amosaa';
import * as _ from 'lodash';
import { IEditoitava, EditoitavaFeatures } from '@shared/components/EpEditointi/EditointiStore';
import { Revision } from '@shared/tyypit';
import { koodiValidator, requiredOneLang } from '@shared/validators/required';
import { Kielet } from '@shared/stores/kieli';
import { computed } from 'vue';
import { $t, $warning } from '@shared/utils/globals';
import { Router, useRouter } from 'vue-router';
import { App } from 'vue';

interface TutkinnonOsaStoreConfig {
  router: Router;
  updateNavigation: () => Promise<void>;
}

export class TutkinnonOsaStore implements IEditoitava {
  constructor(
    private opetussuunnitelmaId: number,
    private koulutustoimijaId: string,
    private tutkinnonosaId: number,
    private perusteId: number,
    private versionumero: number,
    private uusi: boolean) {
  }

  protected static config: TutkinnonOsaStoreConfig;

  public static install(app: App, config: TutkinnonOsaStoreConfig) {
    TutkinnonOsaStore.config = config;
  }

  async acquire() {
    return null;
  }

  async cancel() {
  }

  async editAfterLoad() {
    return this.uusi;
  }

  async history() {
  }

  async load(supportDataProvider?: (data: any) => void) {
    let tutkinnonosaViite: any = {};
    let arviointiasteikot: any = {};
    let perusteenTutkinnonosaViite;
    let perusteenTutkinnonosa;
    let sisaltoviitteetLinkittainLinkkiKohteeseen: SisaltoViiteLinkittavaDto[] = [];


    [tutkinnonosaViite, arviointiasteikot, sisaltoviitteetLinkittainLinkkiKohteeseen] = await Promise.all([
      this.getTutkinnonosaViite().then(r => r.data),
      Arviointiasteikot.getAllArviointiasteikot().then(r => r.data),
      Sisaltoviitteet.getSisaltoviitteetLinkittainLinkkiKohteeseen(this.opetussuunnitelmaId, this.tutkinnonosaId, this.koulutustoimijaId).then(r => r.data),
    ]);

    if (tutkinnonosaViite.linkattuPeruste) {
      this.perusteId = tutkinnonosaViite.linkattuPeruste;
    }

    const perusteId = tutkinnonosaViite.peruste ? tutkinnonosaViite.peruste.id : this.perusteId;
    const peruste = (await Perusteet.getPeruste(perusteId)).data;

    if (tutkinnonosaViite.tosa.tyyppi === 'perusteesta' || tutkinnonosaViite.perusteentutkinnonosa) {
      try {
        perusteenTutkinnonosaViite = (await Perusteet.getTutkinnonOsaViite(perusteId, 'reformi', tutkinnonosaViite.tosa!.perusteentutkinnonosa!)).data;
        perusteenTutkinnonosa = (await Perusteet.getPerusteTutkinnonOsa(perusteId, tutkinnonosaViite.tosa!.perusteentutkinnonosa!)).data as any;
        this.setArvioinnit(perusteenTutkinnonosa, arviointiasteikot);
      }
      catch (e) {
        $warning('perusteen-tutkinnon-osaa-ei-loydy');
        perusteenTutkinnonosaViite = {};
        perusteenTutkinnonosa = {};
      }
    }
    else {
      this.setArvioinnit(tutkinnonosaViite.tosa.omatutkinnonosa, arviointiasteikot);
    }

    supportDataProvider?.({
      sisaltoviitteetLinkittainLinkkiKohteeseen,
    });

    return {
      tutkinnonosaViite: {
        ...tutkinnonosaViite,
        tosa: {
          ...tutkinnonosaViite.tosa,
          ...(tutkinnonosaViite.tosa.tyyppi === 'oma' && !_.has(tutkinnonosaViite.tosa, 'omatutkinnonosa') && { omatutkinnonosa: {} }),
        },
      },
      perusteenTutkinnonosaViite,
      perusteenTutkinnonosa,
      omaTutkinnonosa: {
        koodi: null,
        laajuus: null,
        geneerinenarviointi: null,
        ammattitaitovaatimukset: {},
        ammattitaidonOsoittamistavat: null,
        ...tutkinnonosaViite.tosa.omatutkinnonosa,
        arviointi: tutkinnonosaViite.tosa.omatutkinnonosa?.arviointi ? tutkinnonosaViite.tosa.omatutkinnonosa.arviointi : {
          arvioinninKohdealueet: [],
        },
      },
      arviointiasteikot,
    };
  }

  setArvioinnit(tutkinnonosa, arviointiasteikot) {
    const asteikko = _.get(tutkinnonosa, '.geneerinenArviointiasteikko.arviointiAsteikko');
    const asteikkoId = _.get(tutkinnonosa, '.geneerinenArviointiasteikko._arviointiAsteikko');

    if (!asteikko && asteikkoId) {
      const arviointiAsteikko = _.keyBy(arviointiasteikot, 'id')[asteikkoId];
      const osaamistasot = _.keyBy(arviointiAsteikko.osaamistasot, 'id');
      tutkinnonosa.geneerinenArviointiasteikko.osaamistasonKriteerit = _.map(tutkinnonosa.geneerinenArviointiasteikko.osaamistasonKriteerit, otKriteeri => {
        return {
          ...otKriteeri,
          osaamistaso: osaamistasot[otKriteeri._osaamistaso],
        };
      });
    }
  }

  async getTutkinnonosaViite() {
    if (this.versionumero) {
      const revisions = (await Sisaltoviitteet.getSisaltoviiteRevisions(this.opetussuunnitelmaId, this.tutkinnonosaId, this.koulutustoimijaId)).data as Revision[];
      const rev = revisions[revisions.length - this.versionumero];
      return Sisaltoviitteet.getSisaltoviiteRevision(this.opetussuunnitelmaId, this.tutkinnonosaId, rev.numero, this.koulutustoimijaId);
    }
    else {
      return Sisaltoviitteet.getSisaltoviiteTekstit(this.opetussuunnitelmaId, this.tutkinnonosaId, this.koulutustoimijaId);
    }
  }

  async save(data: any) {
    if (data.tutkinnonosaViite.tosa.omatutkinnonosa) {
      data.tutkinnonosaViite.tosa.omatutkinnonosa = data.omaTutkinnonosa;
    }
    await Sisaltoviitteet.updateTekstiKappaleViite(this.opetussuunnitelmaId, this.tutkinnonosaId, this.koulutustoimijaId, data.tutkinnonosaViite);
    await TutkinnonOsaStore.config.updateNavigation();
  }

  async release() {
  }

  async lock() {
    return null;
  }

  async restore(rev: number) {
    const restoring = (await Sisaltoviitteet.getSisaltoviiteRevision(this.opetussuunnitelmaId, this.tutkinnonosaId, rev, this.koulutustoimijaId)).data;
    await Sisaltoviitteet.updateTekstiKappaleViite(this.opetussuunnitelmaId, this.tutkinnonosaId, this.koulutustoimijaId, restoring);
  }

  async revisions() {
    const data = (await Sisaltoviitteet.getSisaltoviiteRevisions(this.opetussuunnitelmaId, this.tutkinnonosaId, this.koulutustoimijaId)).data;
    return data as Revision[];
  }

  async start() {
  }

  async remove() {
    await Sisaltoviitteet.removeSisaltoViite(this.opetussuunnitelmaId, this.tutkinnonosaId, this.koulutustoimijaId);
    await TutkinnonOsaStore.config.updateNavigation();
    TutkinnonOsaStore.config.router.push({
      name: 'tutkinnonosat',
    });
  }

  public readonly validator = computed(() => {
    return {
      tutkinnonosaViite: {
        tekstiKappale: {
          nimi: {
            ...requiredOneLang(),
          },
        },
        tosa: {
          toteutukset: {
            $each: {
              otsikko: {
                ...requiredOneLang(),
              },
            },
          },
        },
      },
      omaTutkinnonosa: {
        ...koodiValidator(4, true, true, 25),
      },
    };
  });

  async copy(data) {
    const kopioituViite = (await Sisaltoviitteet.kopioiLinkattuSisalto(this.opetussuunnitelmaId, this.koulutustoimijaId, data.tutkinnonosaViite.id)).data;
    await TutkinnonOsaStore.config.updateNavigation();
    TutkinnonOsaStore.config.router.push({
      name: 'tutkinnonosa',
      params: {
        sisaltoviiteId: kopioituViite.id,
      },
    });
  }

  public features(data: any) {
    return computed(() => {
      return {
        editable: data.tutkinnonosaViite.tyyppi !== 'linkki',
        removable: true,
        hideable: false,
        recoverable: data.tutkinnonosaViite.tyyppi !== 'linkki',
        copyable: data.tutkinnonosaViite.tyyppi === 'linkki',
      } as EditoitavaFeatures;
    });
  }

  public static async lisaaOsaAlue(opetussuunnitelmaId, tutkinnonosaId, koulutustoimijaId, el) {
    const sisaltoviite = (await (Sisaltoviitteet.getSisaltoviiteTekstit(opetussuunnitelmaId, tutkinnonosaId, koulutustoimijaId))).data;
    const aiemmatIdt = _.map(sisaltoviite.osaAlueet, 'id');
    sisaltoviite.osaAlueet = [
      ...(sisaltoviite.osaAlueet || []),
      {
        tyyppi: _.toLower(OmaOsaAlueDtoTyyppiEnum.PAIKALLINEN),
        nimi: { [Kielet.getSisaltoKieli.value]: $t('nimeton-osa-alue') },
      } as any,
    ];

    await Sisaltoviitteet.updateTekstiKappaleViite(opetussuunnitelmaId, tutkinnonosaId, koulutustoimijaId, sisaltoviite as any);
    return _.get(_.find((await (Sisaltoviitteet.getSisaltoviiteTekstit(opetussuunnitelmaId, tutkinnonosaId, koulutustoimijaId))).data.osaAlueet, osaalue => !_.includes(aiemmatIdt, osaalue.id)), 'id');
  }
}
