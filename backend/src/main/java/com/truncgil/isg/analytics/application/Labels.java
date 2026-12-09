package com.truncgil.isg.analytics.application;

import java.util.Map;

/** Turkish texts of codes shown in dashboards, spreadsheets and printed forms. */
public final class Labels {

    private static final Map<String, String> STATUSES = Map.of(
            "OPEN", "Açık",
            "ASSIGNED", "Atandı",
            "IN_PROGRESS", "Devam ediyor",
            "ON_HOLD", "Beklemede",
            "RESOLVED", "Çözüldü",
            "CLOSED", "Kapandı",
            "RETURNED", "İSG'ye iade edildi",
            "CANCELLED", "İptal edildi");

    private static final Map<String, String> PRIORITIES = Map.of(
            "P1", "P1 Kritik",
            "P2", "P2 Yüksek",
            "P3", "P3 Orta",
            "P4", "P4 Düşük");

    private static final Map<String, String> EVENTS = Map.ofEntries(
            Map.entry("WORK_ORDER_CREATE", "İş emri açıldı"),
            Map.entry("WORK_ORDER_ASSIGN", "Personele atandı"),
            Map.entry("WORK_ORDER_RETURN", "İSG'ye iade edildi"),
            Map.entry("WORK_ORDER_REROUTE", "Başka birime yönlendirildi"),
            Map.entry("WORK_ORDER_START", "İşe başlandı"),
            Map.entry("WORK_ORDER_HOLD", "Beklemeye alındı"),
            Map.entry("WORK_ORDER_RESUME", "Çalışmaya devam edildi"),
            Map.entry("WORK_ORDER_RESOLVE", "Onarım tamamlandı"),
            Map.entry("WORK_ORDER_VERIFY", "Doğrulandı ve kapatıldı"),
            Map.entry("WORK_ORDER_REOPEN", "Yeniden açıldı"),
            Map.entry("WORK_ORDER_CANCEL", "İptal edildi"),
            Map.entry("WORK_ORDER_CHANGE_DUE_DATES", "Terminler değiştirildi"),
            Map.entry("WORK_ORDER_LINK_DUPLICATE", "Mükerrer bildirim bağlandı"),
            Map.entry("SLA_RESPONSE_WARNING", "Müdahale süresinin %75'i doldu"),
            Map.entry("SLA_RESPONSE_BREACH", "Müdahale süresi aşıldı"),
            Map.entry("SLA_RESOLUTION_BREACH", "Çözüm süresi aşıldı"),
            Map.entry("SLA_RESOLUTION_CRITICAL", "Çözüm süresi iki katına ulaştı"));

    private static final Map<String, String> HOLD_REASONS = Map.of(
            "MATERIAL", "Malzeme bekleniyor",
            "APPROVAL", "Onay bekleniyor",
            "CONTRACTOR", "Yüklenici bekleniyor",
            "PRODUCTION_STOP", "Üretim duruşu bekleniyor",
            "OTHER", "Diğer");

    private Labels() {
    }

    /** Whether the code is a work order status, for validating filters. */
    public static boolean isStatus(String code) {
        return STATUSES.containsKey(code);
    }

    public static String status(String code) {
        return STATUSES.getOrDefault(code, code);
    }

    public static String priority(String code) {
        return PRIORITIES.getOrDefault(code, code);
    }

    /** Timeline entry type, for example {@code WORK_ORDER_START}; unknown codes stay as they are. */
    public static String event(String code) {
        return EVENTS.getOrDefault(code, code);
    }

    public static String holdReason(String code) {
        return HOLD_REASONS.getOrDefault(code, code);
    }
}
