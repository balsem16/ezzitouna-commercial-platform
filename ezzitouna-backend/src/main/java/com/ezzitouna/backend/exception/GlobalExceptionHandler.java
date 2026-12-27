package com.ezzitouna.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<?> handleMaxUpload(MaxUploadSizeExceededException e) {

        return body(HttpStatus.PAYLOAD_TOO_LARGE, "Fichier trop volumineux (max 20 Mo).");
    }

    // @PreAuthorize refusé -> 403 (et non 400)
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> handleAccessDenied(AccessDeniedException e) {

        return body(HttpStatus.FORBIDDEN, "Accès refusé.");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<?> handleBadJson(HttpMessageNotReadableException e) {

        return body(HttpStatus.BAD_REQUEST, "Requête invalide (JSON mal formé).");
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<?> handleMissingParam(MissingServletRequestParameterException e) {

        return body(HttpStatus.BAD_REQUEST,
                "Paramètre manquant : " + e.getParameterName());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<?> handleTypeMismatch(MethodArgumentTypeMismatchException e) {

        return body(HttpStatus.BAD_REQUEST,
                "Paramètre invalide : " + e.getName());
    }

    // Erreur avec un statut précis (404, 409, 429...) : on garde statut et message
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleStatus(ResponseStatusException e) {

        HttpStatus status = HttpStatus.resolve(e.getStatusCode().value());
        return body(status == null ? HttpStatus.BAD_REQUEST : status,
                e.getReason() == null ? "Requête refusée." : e.getReason());
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<?> handleRuntimeException(RuntimeException e) {

        return body(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleException(Exception e) {

        return body(HttpStatus.INTERNAL_SERVER_ERROR,
                e.getMessage() == null ? "Erreur interne du serveur." : e.getMessage());
    }

    private ResponseEntity<?> body(HttpStatus status, String message) {

        return ResponseEntity
                .status(status)
                .body(Map.of(
                        "message", message == null ? "" : message,
                        "status", status.value()
                ));
    }
}
