package com.truncgil.isg.user.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.truncgil.isg.user.domain.MemberRole;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class EmployeeRowParserTest {

    @Test
    void matchesHeadersLooselyAndReadsRows() {
        List<EmployeeRow> rows = EmployeeRowParser.parse(List.of(
                List.of("SİCİL NO", "Adı Soyadı", "E-Posta", "Birim", "Birim Rolü"),
                List.of("10042", "Ayşe Yılmaz", "ayse@example.com", "ELEK", "Sorumlu"),
                List.of("", "", "", "", ""),
                List.of("10043", "Ali Kaya", "", "ELEK", "")));

        assertThat(rows).hasSize(2);
        EmployeeRow first = rows.getFirst();
        assertThat(first.valid()).isTrue();
        assertThat(first.rowNumber()).isEqualTo(2);
        assertThat(first.memberRole()).isEqualTo(MemberRole.MANAGER);
        assertThat(rows.get(1).rowNumber()).isEqualTo(4);
        assertThat(rows.get(1).email()).isNull();
        assertThat(rows.get(1).memberRole()).isEqualTo(MemberRole.STAFF);
    }

    @ParameterizedTest
    @ValueSource(strings = {"a@b.co", "ayse.yilmaz@mail.example.com.tr", "x+tag@sub.domain.io"})
    void acceptsWellFormedEmails(String email) {
        assertThat(EmployeeRowParser.validEmail(email)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"plain", "a@b", "a@.b.co", "a@b.co.", "a@b..co", "a@@b.co", "a b@c.co",
        "a@b c.co", "@b.co"})
    void rejectsMalformedEmails(String email) {
        assertThat(EmployeeRowParser.validEmail(email)).isFalse();
    }

    @Test
    void rejectsEmailsLongerThan254Characters() {
        assertThat(EmployeeRowParser.validEmail("a".repeat(250) + "@b.co")).isFalse();
    }

    @Test
    void reportsEveryProblemOfARow() {
        List<EmployeeRow> rows = EmployeeRowParser.parse(List.of(
                List.of("Sicil No", "Ad Soyad", "E-posta", "Birim Rolü"),
                List.of("10042", "Ayşe Yılmaz", "ayse@example.com", ""),
                List.of("10042", "", "not-an-email", "Usta"),
                List.of("bad no!", "Can Er", "AYSE@example.com", "")));

        assertThat(rows.get(0).valid()).isTrue();
        assertThat(rows.get(1).errors()).hasSize(4)
                .anyMatch(e -> e.contains("tekrar ediyor (ilk kez satır 2)"))
                .anyMatch(e -> e.startsWith("Ad soyad boş"))
                .anyMatch(e -> e.startsWith("E-posta geçersiz"))
                .anyMatch(e -> e.startsWith("Birim rolü için birim kodu gerekli"));
        assertThat(rows.get(2).errors()).hasSize(2)
                .anyMatch(e -> e.startsWith("Sicil no en fazla"))
                .anyMatch(e -> e.startsWith("E-posta dosyada tekrar ediyor"));
    }

    @Test
    void rejectsFilesWithoutRequiredColumns() {
        assertThatThrownBy(() -> EmployeeRowParser.parse(List.of(List.of("Ad Soyad", "Unvan"))))
                .extracting("code").isEqualTo("MISSING_COLUMNS");
        assertThatThrownBy(() -> EmployeeRowParser.parse(List.of()))
                .extracting("code").isEqualTo("EMPTY_FILE");
    }
}
