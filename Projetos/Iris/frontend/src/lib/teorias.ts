/**
 * As teorias de RI das leituras comparadas. O nome e a obra de base são FIXOS e escritos aqui: o modelo não cita autor
 * nem obra, porque ninguém confere a referência que ele inventa. A obra é indicação de leitura, não fonte da análise.
 */
import type { NivelDeAnalise } from "../types/cenario";
import type { TeoriaDeRI } from "../types/investigacao";

export const TEORIAS: Record<TeoriaDeRI, { nome: string; olha: string; paraLer: string }> = {
  realismo: {
    nome: "Realismo",
    olha: "poder, segurança e sobrevivência dos Estados",
    paraLer: "WALTZ, Kenneth N. Theory of International Politics. Reading: Addison-Wesley, 1979.",
  },
  institucionalismo: {
    nome: "Institucionalismo liberal",
    olha: "regras, instituições e interdependência",
    paraLer: "KEOHANE, Robert O. After Hegemony: Cooperation and Discord in the World Political Economy. Princeton: Princeton University Press, 1984.",
  },
  construtivismo: {
    nome: "Construtivismo",
    olha: "identidades, normas e como os atores se veem",
    paraLer: "WENDT, Alexander. Anarchy is what states make of it: the social construction of power politics. International Organization, v. 46, n. 2, p. 391-425, 1992.",
  },
};

export const NIVEL_DE_ANALISE: Record<NivelDeAnalise, string> = {
  individuo: "indivíduo",
  estado: "Estado",
  sistema: "sistema internacional",
};
