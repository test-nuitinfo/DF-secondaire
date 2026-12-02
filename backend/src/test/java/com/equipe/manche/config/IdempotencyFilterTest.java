package com.equipe.manche.config;

import com.equipe.manche.model.ProcessedRequest;
import com.equipe.manche.repository.ProcessedRequestRepository;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class IdempotencyFilterTest {

    private ProcessedRequestRepository repository;
    private IdempotencyFilter filter;
    private AtomicInteger traitements;

    @BeforeEach
    void setUp() {
        repository = mock(ProcessedRequestRepository.class);
        filter = new IdempotencyFilter(repository);
        traitements = new AtomicInteger();
    }

    private MockFilterChain chaine() {
        return new MockFilterChain(new jakarta.servlet.http.HttpServlet() {
            @Override
            protected void service(jakarta.servlet.http.HttpServletRequest req, HttpServletResponse res)
                    throws java.io.IOException {
                traitements.incrementAndGet();
                res.setStatus(201);
                res.setContentType("application/json");
                res.getWriter().write("{\"id\":1}");
            }
        });
    }

    private MockHttpServletRequest post(String key) {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/test");
        if (key != null) req.addHeader(IdempotencyFilter.KEY_HEADER, key);
        return req;
    }

    @Test
    void premiereRequeteTraiteeEtEnregistree() throws Exception {
        when(repository.findById("k1")).thenReturn(Optional.empty());
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(post("k1"), res, chaine());

        assertThat(traitements.get()).isEqualTo(1);
        assertThat(res.getStatus()).isEqualTo(201);
        assertThat(res.getContentAsString()).isEqualTo("{\"id\":1}");
        assertThat(res.getHeader(IdempotencyFilter.REPLAYED_HEADER)).isNull();
        ArgumentCaptor<ProcessedRequest> captor = ArgumentCaptor.forClass(ProcessedRequest.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getResponseBody()).isEqualTo("{\"id\":1}");
    }

    @Test
    void requeteDejaTraiteeRejoueeSansRetraitement() throws Exception {
        when(repository.findById("k1")).thenReturn(Optional.of(
                new ProcessedRequest("k1", "POST", "/api/test", 201, "application/json", "{\"id\":1}")));
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(post("k1"), res, chaine());

        assertThat(traitements.get()).isZero();
        assertThat(res.getStatus()).isEqualTo(201);
        assertThat(res.getContentAsString()).isEqualTo("{\"id\":1}");
        assertThat(res.getHeader(IdempotencyFilter.REPLAYED_HEADER)).isEqualTo("true");
        verify(repository, never()).save(any());
    }

    @Test
    void cleReutiliseeSurAutreUrlRefusee() throws Exception {
        when(repository.findById("k1")).thenReturn(Optional.of(
                new ProcessedRequest("k1", "POST", "/api/autre", 201, "application/json", "{}")));
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(post("k1"), res, chaine());

        assertThat(traitements.get()).isZero();
        assertThat(res.getStatus()).isEqualTo(422);
    }

    @Test
    void sansCleLaRequetePasseSansEnregistrement() throws Exception {
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(post(null), res, chaine());

        assertThat(traitements.get()).isEqualTo(1);
        verifyNoInteractions(repository);
    }
}
