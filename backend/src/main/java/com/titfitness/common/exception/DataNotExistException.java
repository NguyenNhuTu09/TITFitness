package com.titfitness.common.exception;

public class DataNotExistException extends IllegalArgumentException {

    public DataNotExistException(String msg) {
        super(msg);
    }
}
