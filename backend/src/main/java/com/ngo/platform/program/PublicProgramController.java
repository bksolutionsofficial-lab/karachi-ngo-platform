package com.ngo.platform.program;

import com.ngo.platform.program.dto.ProgramResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/programs")
@Tag(name = "Public — Programs")
public class PublicProgramController {

    private final ProgramService programService;

    public PublicProgramController(ProgramService programService) {
        this.programService = programService;
    }

    @GetMapping
    @Operation(summary = "Published programmes")
    public ResponseEntity<List<ProgramResponse>> list() {
        return ResponseEntity.ok(programService.publicList());
    }

    @GetMapping("/{slug}")
    @Operation(summary = "A published programme by slug")
    public ResponseEntity<ProgramResponse> detail(@PathVariable String slug) {
        return ResponseEntity.ok(programService.publicDetail(slug));
    }
}
