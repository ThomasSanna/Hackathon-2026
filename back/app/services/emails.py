"""Personal-link e-mails in French, Italian and Corsican.

The Italian and Corsican wording should be proofread by native speakers before production.
"""

from enum import StrEnum

from app.core.config import get_settings
from app.core.security import OpaqueToken
from app.models.enums import Locale
from app.services.mailer import Email


class LinkKind(StrEnum):
    # The value is the front-end path segment that reads the token.
    REGISTRATION = "access/registration"
    SPONSORSHIP = "access/sponsorship"
    BOOKING = "access/booking"
    INVITATION = "invitation"


_SUBJECTS = {
    Locale.FR: "FiereLink : votre lien personnel",
    Locale.IT: "FiereLink: il suo link personale",
    Locale.CO: "FiereLink : u vostru ligame persunale",
}

_BODIES = {
    Locale.FR: (
        "Bonjour,\n\n"
        "Voici votre lien personnel pour {purpose} ({event}) :\n{link}\n\n"
        "Ce lien est valable jusqu'au {expires}. Ne le transmettez à personne.\n"
        "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n"
    ),
    Locale.IT: (
        "Buongiorno,\n\n"
        "ecco il suo link personale per {purpose} ({event}):\n{link}\n\n"
        "Il link è valido fino al {expires}. Non lo condivida con nessuno.\n"
        "Se non ha fatto lei questa richiesta, ignori questo messaggio.\n"
    ),
    Locale.CO: (
        "Bonghjornu,\n\n"
        "Eccu u vostru ligame persunale per {purpose} ({event}) :\n{link}\n\n"
        "Stu ligame hè validu sin'à u {expires}. Ùn u date à nimu.\n"
        "S'ellu ùn hè micca voi chì avete fattu sta dumanda, ùn ne tenite micca contu.\n"
    ),
}

_PURPOSES = {
    LinkKind.REGISTRATION: {
        Locale.FR: "suivre et compléter votre inscription d'exposant",
        Locale.IT: "seguire e completare la sua iscrizione come espositore",
        Locale.CO: "seguità è cumplettà a vostra iscrizzione d'espunitore",
    },
    LinkKind.SPONSORSHIP: {
        Locale.FR: "suivre votre demande de partenariat",
        Locale.IT: "seguire la sua richiesta di partenariato",
        Locale.CO: "seguità a vostra dumanda di partenariatu",
    },
    LinkKind.BOOKING: {
        Locale.FR: "retrouver votre réservation d'entrée",
        Locale.IT: "ritrovare la sua prenotazione d'ingresso",
        Locale.CO: "ritruvà a vostra riservazione d'entrata",
    },
    LinkKind.INVITATION: {
        Locale.FR: "rejoindre l'équipe d'organisation",
        Locale.IT: "unirsi alla squadra organizzativa",
        Locale.CO: "ghjunghje à a squadra d'urganizazione",
    },
}


def localized(text: dict[str, str], locale: Locale) -> str:
    """Pick the requested translation, falling back to French, then to any available one."""
    return text.get(locale.value) or text.get(Locale.FR.value) or next(iter(text.values()), "")


def personal_link(kind: LinkKind, locale: Locale, token: str) -> str:
    # The token sits in the URL fragment, which browsers never send to servers or in referrers.
    return f"{get_settings().public_app_url}/{locale.value}/{kind.value}#token={token}"


def personal_link_email(
    *, to: str, kind: LinkKind, locale: Locale, event: str, token: OpaqueToken
) -> Email:
    body = _BODIES[locale].format(
        purpose=_PURPOSES[kind][locale],
        event=event,
        link=personal_link(kind, locale, token.value),
        expires=token.expires_at.strftime("%d/%m/%Y"),
    )
    return Email(to=to, subject=_SUBJECTS[locale], body=body)
