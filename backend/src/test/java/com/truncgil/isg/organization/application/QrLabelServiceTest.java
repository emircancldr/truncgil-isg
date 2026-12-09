package com.truncgil.isg.organization.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.truncgil.isg.organization.domain.Equipment;
import com.truncgil.isg.organization.domain.EquipmentRepository;
import com.truncgil.isg.organization.domain.Location;
import com.truncgil.isg.organization.domain.LocationRepository;
import com.truncgil.isg.organization.domain.LocationType;
import com.truncgil.isg.organization.domain.Site;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class QrLabelServiceTest {

    private final LocationRepository locations = mock(LocationRepository.class);
    private final EquipmentRepository equipment = mock(EquipmentRepository.class);
    private final QrLabelPrinter printer = mock(QrLabelPrinter.class);

    private final Location building =
            Location.root(new Site("S", "Tesis"), "B", "A Blok", LocationType.BUILDING);
    private final Location line = building.child("B-1", "Pres Hattı", LocationType.LINE);

    @Test
    void labelsCarryTheParentPathAndALinkWhenABaseUrlIsSet() {
        line.assignQrCode("L-ABCDEFGHJK");
        Equipment press = new Equipment(line, "PRS", "Pres");
        press.assignQrCode("E-ABCDEFGHJK");
        when(locations.findAllByIdIn(anyCollection()))
                .thenAnswer(call -> List.of(building, line).stream()
                        .filter(l -> call.<Collection<UUID>>getArgument(0).contains(l.getId()))
                        .toList());
        when(equipment.findAllByIdIn(anyCollection())).thenReturn(List.of(press));

        service("https://isg.example.com/q/").print(List.of(line.getId()), List.of(press.getId()));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<QrLabel>> labels = ArgumentCaptor.forClass(List.class);
        verify(printer).print(labels.capture());
        assertThat(labels.getValue()).containsExactly(
                new QrLabel("L-ABCDEFGHJK", "https://isg.example.com/q/L-ABCDEFGHJK",
                        "Pres Hattı", "A Blok"),
                new QrLabel("E-ABCDEFGHJK", "https://isg.example.com/q/E-ABCDEFGHJK", "Pres",
                        "A Blok › Pres Hattı"));
    }

    @Test
    void withoutABaseUrlTheCodeItselfIsEncoded() {
        line.assignQrCode("L-ABCDEFGHJK");
        when(locations.findAllByIdIn(anyCollection())).thenReturn(List.of(line));

        service("").print(List.of(line.getId()), List.of());

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<QrLabel>> labels = ArgumentCaptor.forClass(List.class);
        verify(printer).print(labels.capture());
        assertThat(labels.getValue().getFirst().payload()).isEqualTo("L-ABCDEFGHJK");
    }

    @Test
    void choicesAreLimited() {
        QrLabelService service = service("");
        assertThatThrownBy(() -> service.print(List.of(), List.of()))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("Choose");
        List<UUID> tooMany = IntStream.range(0, QrLabelService.MAX_LABELS + 1)
                .mapToObj(i -> UUID.randomUUID()).toList();
        assertThatThrownBy(() -> service.print(tooMany, List.of()))
                .isInstanceOf(BusinessRuleException.class).hasMessageContaining("240");
        when(locations.findAllByIdIn(anyCollection())).thenReturn(List.of());
        assertThatThrownBy(() -> service.print(List.of(UUID.randomUUID()), List.of()))
                .isInstanceOf(NotFoundException.class);
    }

    private QrLabelService service(String baseUrl) {
        return new QrLabelService(locations, equipment, printer, baseUrl);
    }
}
