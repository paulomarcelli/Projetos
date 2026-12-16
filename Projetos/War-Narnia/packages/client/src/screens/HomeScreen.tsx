import { Button } from '../components/ui/Button';
import { setState } from '../net/store';

/** (1) Tela inicial com a identidade de Nárnia: a própria arte do mapa ao fundo. */
export function HomeScreen() {
  return (
    <div className="home">
      <div className="home__art" aria-hidden="true" />
      <main className="home__content" id="conteudo">
        <p className="home__eyebrow">Estratégia · 42 territórios · 6 regiões</p>
        <h1 className="home__title">
          <span className="home__war">WAR</span>
          <span className="home__sub">As Crônicas de Nárnia</span>
        </h1>
        <p className="home__lead">De Cair Paravel às Ilhas Orientais, lidere seu exército e cumpra seu objetivo secreto.</p>
        <div className="home__actions">
          <Button
            variant="primary"
            className="btn--lg"
            onClick={() => void import('../net/solo').then((m) => m.iniciarSolo())}
          >
            Solo 3D · 3 bots
          </Button>
          {location.protocol !== 'file:' && (
            <Button variant="secondary" icon="swords" onClick={() => setState({ screen: 'menu' })} className="btn--lg">
              Jogar online
            </Button>
          )}
        </div>
        <ul className="home__features" aria-label="Como funciona">
          <li>
            <strong>Solo 3D</strong> termina ao fechar a aba.
          </li>
          {location.protocol !== 'file:' && (
            <>
              <li>
                <strong>Partidas online</strong> com link de convite — cada um no seu navegador.
              </li>
              <li>
                <strong>Retome uma partida online</strong> ao voltar pelo mesmo navegador.
              </li>
            </>
          )}
        </ul>
      </main>
    </div>
  );
}
