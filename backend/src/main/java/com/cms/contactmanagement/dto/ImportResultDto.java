package com.cms.contactmanagement.dto;

import lombok.Builder;
import lombok.Value;

import java.util.List;

@Value
@Builder
public class ImportResultDto {
    int totalRows;
    int importedSuccessfully;
    int skippedCount;
    List<String> skippedReasons;
}
