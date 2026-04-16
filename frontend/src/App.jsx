import { useState } from 'react'
import heroImage from './assets/career-hero.svg'
import journeyImage from './assets/career-journey.svg'
import './App.css'

const emptyForm = {
  full_name: '',
  email: '',
  phone: '',
  birth_date: '',
  target_area: '',
  education_level: 'Ensino médio',
  status: 'Novo lead',
  notes: '',
}

const educationOptions = [
  'Ensino médio',
  'Técnico',
  'Graduação em andamento',
  'Graduação completa',
  'Pós-graduação',
]

const promiseCards = [
  {
    eyebrow: 'Clareza',
    title: 'Descubra sua próxima direção',
    description:
      'Pare de correr em círculos e entenda quais movimentos fazem sentido para seu momento profissional.',
  },
  {
    eyebrow: 'Posicionamento',
    title: 'Construa uma presença mais forte',
    description:
      'Ajuste sua narrativa, sua confiança e a forma como o mercado enxerga o seu potencial.',
  },
  {
    eyebrow: 'Ação',
    title: 'Saia da intenção e entre em execução',
    description:
      'Com um plano claro e acompanhamento, a mudança deixa de ser desejo e vira movimento real.',
  },
]

function App() {
  const isRegistrationPage = window.location.pathname.startsWith('/cadastro')
  const [formData, setFormData] = useState(emptyForm)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')
    setFeedback('')

    try {
      const response = await fetch('/api/students', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        const messages = data.errors ? Object.values(data.errors) : [data.error]
        throw new Error(messages.filter(Boolean).join(' '))
      }

      setFormData(emptyForm)
      setFeedback('Recebemos seu cadastro. Em breve entraremos em contato.')
    } catch (submitError) {
      setError(submitError.message || 'Não foi possível enviar seu cadastro.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isRegistrationPage) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <a className="brand-link" href="/">
            <span className="brand-mark">Transformação de carreira</span>
          </a>
          <nav className="topbar-nav">
            <a href="/">Página inicial</a>
          </nav>
        </header>

        <section className="lead-panel registration-page">
          <div className="registration-hero">
            <div className="registration-copy">
              <span className="eyebrow">Cadastro</span>
              <h2>Quero viver essa transformação</h2>
              <p className="panel-copy">
                Preencha seus dados para receber contato e entender como essa
                jornada pode acelerar sua virada profissional.
              </p>

              <div className="registration-points">
                <article>
                  <strong>Direção</strong>
                  <span>Descubra para onde ir com mais clareza.</span>
                </article>
                <article>
                  <strong>Presença</strong>
                  <span>Reposicione sua narrativa com mais força.</span>
                </article>
                <article>
                  <strong>Ação</strong>
                  <span>Construa um plano viável para sair do lugar.</span>
                </article>
              </div>
            </div>

            <div className="registration-visual">
              <img src={journeyImage} alt="Visual premium da jornada profissional" />
              <div className="registration-card">
                <span>Etapa inicial</span>
                <strong>Seu cadastro abre a porta para a próxima fase.</strong>
              </div>
            </div>
          </div>

          <form className="student-form" onSubmit={handleSubmit}>
            <label>
              Nome completo
              <input
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Ex.: Ana Souza"
                required
              />
            </label>

            <label>
              E-mail
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="ana@exemplo.com"
                required
              />
            </label>

            <label>
              Telefone
              <input
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="(11) 99999-9999"
                required
              />
            </label>

            <label>
              Data de nascimento
              <input
                name="birth_date"
                type="date"
                value={formData.birth_date}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Cargo atual
              <input
                name="target_area"
                value={formData.target_area}
                onChange={handleChange}
                placeholder="Ex.: Assistente financeiro, Auxiliar administrativo, Analista de dados"
                required
              />
            </label>

            <label>
              Nível atual
              <select
                name="education_level"
                value={formData.education_level}
                onChange={handleChange}
              >
                {educationOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="full-width">
              O que você quer transformar na sua carreira?
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows="5"
                placeholder="Conte seu momento atual, sua meta e o que está buscando."
              />
            </label>

            <div className="full-width form-footer">
              <div className="feedback-stack" aria-live="polite">
                {feedback ? <p className="feedback success">{feedback}</p> : null}
                {error ? <p className="feedback error">{error}</p> : null}
              </div>
              <button className="primary-button" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Enviando...' : 'Quero dar o próximo passo'}
              </button>
            </div>
          </form>
        </section>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand-link" href="/">
          <span className="brand-mark">Transformação de carreira</span>
        </a>
        <nav className="topbar-nav">
          <a href="#jornada">Jornada</a>
          <a href="#beneficios">Benefícios</a>
          <a href="/cadastro">Cadastro</a>
        </nav>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">Reposicione sua história profissional</span>
          <h1>Transforme talento em direção, presença e movimento.</h1>
          <p>
            Um programa pensado para quem quer reconstruir a carreira com mais
            clareza, confiança e potência de execução.
          </p>

          <div className="hero-actions">
            <a className="primary-button" href="/cadastro">
              Acessar cadastro
            </a>
            <span className="hero-note">
              Mentoria estratégica, plano de ação e posicionamento
            </span>
          </div>

          <div className="hero-stats">
            <article>
              <strong>Nova visão</strong>
              <span>Para sair da dúvida e entrar em rota</span>
            </article>
            <article>
              <strong>Nova presença</strong>
              <span>Para comunicar valor com mais segurança</span>
            </article>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-glow" />
          <img src={heroImage} alt="Profissionais construindo uma nova jornada" />
          <div className="floating-card">
            <span>Próximo passo</span>
            <strong>Mais clareza. Mais estratégia. Mais ação.</strong>
          </div>
        </div>
      </section>

      <section className="promise-grid" id="beneficios">
        {promiseCards.map((card) => (
          <article key={card.title} className="promise-card">
            <span>{card.eyebrow}</span>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
          </article>
        ))}
      </section>

      <section className="journey-section" id="jornada">
        <div className="journey-visual">
          <img src={journeyImage} alt="Linha visual da jornada de transformação" />
        </div>

        <div className="journey-copy">
          <span className="eyebrow">Uma experiência comercial de verdade</span>
          <h2>Uma one page feita para atrair atenção e converter interesse.</h2>
          <p>
            Aqui o visitante encontra proposta clara, atmosfera premium, impacto
            visual e um convite direto para iniciar a conversa. Nada de painel
            interno, nada de dados expostos, nada de linguagem técnica de
            desenvolvedor.
          </p>

          <ul className="journey-list">
            <li>Mensagem focada no desejo do público</li>
            <li>Visual escuro com destaque para contraste e profundidade</li>
            <li>Imagens autorais locais para dar mais presença à marca</li>
            <li>Captação direta de leads em uma página dedicada de cadastro</li>
          </ul>
        </div>
      </section>

      <section className="testimonial-band">
        <p>
          “A mudança começa quando você para de tentar caber na vida atual e decide
          construir a próxima.”
        </p>
      </section>

      <section className="cta-panel">
        <div>
          <span className="eyebrow">Pronto para começar?</span>
          <h2>Abra a página de cadastro e dê o próximo passo.</h2>
        </div>
        <a className="primary-button" href="/cadastro">
          Ir para o cadastro
        </a>
      </section>
    </div>
  )
}

export default App
