import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultContactMessengers, normalizeContactMessengers, readContactMessengers } from '../../src/lib/contact-messengers.ts';

test('uses both supplied direct chat links and the WhatsApp username', () => {
    assert.deepEqual(normalizeContactMessengers({}), {
        viberUrl: 'https://viber.me/359895938809',
        whatsappUrl: 'https://wa.me/359895938809',
        whatsappUsername: '@dr.necrotix',
    });
});

test('accepts verified destination formats, not usernames placed in an unsupported URL', () => {
    assert.equal(normalizeContactMessengers({ whatsappUrl: 'https://wa.me/message/BusinessToken' }).whatsappUrl, 'https://wa.me/message/BusinessToken');
    assert.equal(normalizeContactMessengers({ whatsappUrl: 'https://wa.me/359888000000' }).whatsappUrl, 'https://wa.me/359888000000');
    for (const whatsappUrl of ['https://wa.me/@profile', 'https://wa.me.example.com/message/Truth', 'http://wa.me/message/BusinessToken']) {
        assert.equal(normalizeContactMessengers({ whatsappUrl }).whatsappUrl, '');
    }
});

test('keeps unspecified general-settings fields and lets the owner clear each banner', () => {
    const form = new FormData();
    assert.deepEqual(readContactMessengers(form, defaultContactMessengers), defaultContactMessengers);
    form.set('viberUrl', '');
    form.set('whatsappUsername', '');
    form.set('whatsappUrl', '');
    assert.deepEqual(readContactMessengers(form, defaultContactMessengers), { viberUrl: '', whatsappUsername: '', whatsappUrl: '' });
    form.set('viberUrl', 'https://example.net/viber');
    assert.throws(() => readContactMessengers(form, defaultContactMessengers), /HTTPS Viber/);
});
